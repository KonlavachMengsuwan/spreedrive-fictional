"""Build compact supplements to data/berlin.json from the same Berlin OSM extract.
Run python3 tools/blocks.py /path/to/berlin.osm.pbf with osmium and Shapely 2.
No shop names, addresses, identities or vehicle data are copied.
"""
import json
import math
from pathlib import Path
import re
import sys
import osmium as osm
import shapely as sh

city = json.loads(Path('data/berlin.json').read_text())
west, north, east, south = city['bounds']
lon0, lat0, sx, sz = city['origin']


def project(n):
    return round((n.lon - lon0) * sx, 1), round((n.lat - lat0) * sz, 1)


def inside(x, z, margin=120):
    return west - margin < x < east + margin and north - margin < z < south + margin


def number(text, default=0):
    m = re.search(r'[0-9]+(?:[.,][0-9]+)?', text or '')
    return float(m[0].replace(',', '.')) if m else default


def source(path):
    # Include multipolygons and building:part geometry absent from the road file.
    tagged, lanes = [], {}
    pipeline = osm.FileProcessor(path).with_areas().with_filter(
        osm.filter.KeyFilter('building', 'building:part', 'turn:lanes', 'turn:lanes:forward', 'turn:lanes:backward'))
    for obj in pipeline:
        if obj.is_area():
            for ring in obj.outer_rings():
                if len(ring) > 3 and inside(*project(ring[0]), 480):
                    tagged.append((dict(obj.tags), [project(n) for n in ring]))
        elif obj.is_way() and len(obj.nodes) > 1:
            t = obj.tags
            left = t.get('turn:lanes:forward', t.get('turn:lanes'))
            right = t.get('turn:lanes:backward')
            if not (left or right) or not inside(*project(obj.nodes[0]), 750):
                continue
            points = [project(n) for n in obj.nodes]
            if t.get('oneway') == '-1':
                points.reverse()
            for a, b in zip(points, points[1:]):
                if left:
                    lanes[a] = (left, b)
                if right:
                    lanes[b] = (right, a)
    return tagged, lanes


def lane_arrows(text):
    # Packed glyphs. Skip uncertain markings such as a designated bus lane.
    codes = {'left': 1, 'through': 2, 'right': 4}
    return ''.join(str(sum(codes.get(k, 0) for k in set(turn.split(';')))) for turn in text.split('|'))


def build(rows, lanes):
    base = city['buildings']
    geometry = [sh.Polygon(b[2]) for b in base]
    idx = sh.STRtree(geometry)
    roadbeds, arrows = [], {}
    for edge, (a, b, _, L, _, rank, _) in enumerate(city['roads']):
        n = abs(L)
        w = 4.7 if n == 1 else max(7.2 if rank else 6.8, n * (3.48 if rank else 3.26))
        p, q = (tuple(city['nodes'][k][:2]) for k in [a, b])
        roadbeds.append(sh.LineString([p, q]).buffer(w * .5 + .4, quad_segs=5))
        for start, end in ([(p, q)] if L > 0 else [(p, q), (q, p)]):
            if start not in lanes or math.dist(start, end) < 10:
                continue
            text, v = lanes[start]
            marks = lane_arrows(text)
            if '0' * len(marks) == marks or len(marks) != (n if L > 0 else n // 2):
                continue
            u = math.dist(start, v)
            align = sum((x-a)*(y-a) for a, x, y in zip(start, v, end))
            if u and align > .92 * u * math.dist(start, end):
                arrows[edge if start == p else -1 - edge] = marks
    road = sh.STRtree(roadbeds)

    def form(t):
        material = t.get('building:material')
        if material == 'brick':
            return 3
        if material in ['glass', 'glass;steel']:
            return 2
        if t.get('building') in ['church', 'cathedral', 'university', 'public', 'civic', 'museum']:
            return 3
        if t.get('building') in ['train_station', 'industrial', 'warehouse', 'service', 'viaduct']:
            return 4
        if t.get('building') in ['office', 'commercial', 'hotel', 'retail']:
            return 2
        return 1

    def profile(t):
        roof = t.get('roof:shape')
        shape = 0 if not roof else 1 if roof == 'flat' else 3 if roof in ['pyramidal', 'dome', 'cone', 'onion'] else 2
        return shape + (10 if t.get('building:material') == 'brick' else 20 if t.get('building:material') == 'glass' else 0)

    profiles = [0] * len(base)
    overlaps, parts, extras = {}, {}, []
    for i in set(road.query(geometry, predicate='intersects')[0]):
        g = geometry[i]
        # Arcades and railway viaducts crossing the simplified carriageway need clearance.
        if any(roadbeds[j].intersection(g).area > 2.5 for j in road.query(g)):
            overlaps[int(i)] = 6

    for t, coords in rows:
        kind, part = t.get('building'), t.get('building:part')
        if (not kind and not part) or kind in ['no', 'construction'] or t.get('location') == 'underground':
            continue
        p = sh.Polygon(coords)
        if p.area < 13 or not p.is_valid or not inside(p.centroid.x, p.centroid.y, 245):
            continue
        matching = idx.query(p.representative_point(), predicate='within')
        level = number(t.get('building:levels'))
        low = number(t.get('min_height'), number(t.get('building:min_level')) * 3.35)
        high = number(t.get('height'), level * 3.35)
        code = profile(t)
        if kind and p.area >= 56 and kind not in ['garage', 'shed', 'kiosk', 'roof', 'bridge', 'carport']:
            if len(matching):
                i = min(matching, key=lambda x: abs(geometry[x].area - p.area))
                if abs(p.area - geometry[i].area) < p.area * .14:
                    profiles[i] = code
                    if 3 < low < base[i][0] - 1:
                        overlaps[int(i)] = max(round(low), overlaps.get(i, 0))
            continue
        if part and not kind:
            if part in ['elevator', 'column', 'steps', 'door', 'stairs', 'roof', 'antenna'] or not len(matching):
                continue
            if high < 9 or high < low + 1 or p.area < 29:
                continue
            i = max(matching, key=lambda x: geometry[x].area)
            if p.area > geometry[i].area * 1.05:
                continue
            parts.setdefault(i, []).append((p, high, low, code))
            continue
        if not kind or kind in ['column', 'steps', 'stairs', 'container', 'waste_disposal']:
            continue
        if len(matching) or len(road.query(p, predicate='intersects')):
            continue
        canopy = kind in ['roof', 'bridge', 'carport']
        high = max(3, min(30, high or (5.5 if kind == 'bridge' else 3.45 if canopy else 4.5)))
        if canopy:
            low = high - .45
        if low >= high:
            continue
        extras.append((p, high, low, 5 if canopy else form(t), code))
    heights = {}
    raised = []
    for i, segments in parts.items():
        area = geometry[i].area
        largest = max(p.area for p, *_ in segments)
        broad = [h for p, h, low, _ in segments if p.area > .22 * largest and low < 6]
        roof = base[i][0]
        if len(broad) > 1 and sum(p.area for p, _, low, _ in segments if low < 6) > .72 * area:
            roof = max(5, min(roof, round(min(broad))))
        extensions = []
        for p, high, low, code in segments:
            base_h = max(roof, low)
            if high < base_h + 2.2 or high > 185 or p.area > area * .975:
                continue
            extensions.append((p, high, base_h, base[i][1] or 2, code))
        if extensions:
            heights[int(i)] = roof
            profiles[i] = 1
            raised.extend(extensions)

    def pack(row):
        p, high, low, style, code = row
        ring = list(p.simplify(.65).exterior.coords)[:-1]
        return [round(high * 10), style, round(low * 10), code, *[round(v * 10) for xy in ring for v in xy]]

    data = dict(credit=city['credit'], source=city['source'], base=len(base), extra=len(extras),
                parts=len(raised), features=profiles, lift=overlaps, height=heights,
                footprints=[pack(r) for r in extras + raised], lanes=arrows)
    print(f'{len(extras)} additional footprints, {len(raised)} raised parts, {len(arrows)} approaches')
    return data


if __name__ == '__main__':
    data = build(*source(sys.argv[1] if len(sys.argv) > 1 else 'tmp/osm/berlin.osm.pbf'))
    Path('data/blocks.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
