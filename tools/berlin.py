"""Generate the ODbL Berlin map subset used by Free Drive. Run from repository root."""
import osmium as osm, math, sys, json, os, pickle, random, re
from pathlib import Path
import networkx as nx
import shapely as sh
import numpy as np
from collections import Counter,defaultdict
folder=Path('tmp/osm'); folder.mkdir(exist_ok=True,parents=True)
cache=folder/'extract.cache'
origin=[13.38,52.516,67750,-111280]
def proj(lon,lat):
 return (round((lon-origin[0])*origin[2],1),round((lat-origin[1])*origin[3],1))
def inside(x,z,pad=0):
 return -4110-pad<x<3200+pad and -1310-pad<z<1570+pad
if not cache.exists():
 src=sys.argv[1] if len(sys.argv)>1 else folder/'berlin.osm.pbf'
 nodes={}; ways=[];trees=[];water=[]
 print('Reading',src,flush=True)
 f=osm.FileProcessor(str(src)).with_locations('sparse_mem_array').with_filter(osm.filter.KeyFilter('highway','building','natural','landuse','waterway','leisure','amenity','railway','water'))
 for v in f:
  if v.is_node():
   if not 13.31<v.location.lon<13.44 or not 52.494<v.location.lat<52.534:continue
   p=proj(v.location.lon,v.location.lat)
   if inside(*p,180):
    if v.tags.get('natural')=='tree':trees.append(p)
    if 'highway' in v.tags:nodes[v.id]=dict(v.tags)
  elif v.is_way() and len(v.nodes)>1:
   if not 13.29<v.nodes[0].lon<13.46 or not 52.48<v.nodes[0].lat<52.55:continue
   if not any(inside(*proj(p.lon,p.lat),370) for p in (v.nodes[0],v.nodes[-1],v.nodes[len(v.nodes)//2])):continue
   pts=[(n.ref,*proj(n.lon,n.lat)) for n in v.nodes]
   ways.append((v.id,dict(v.tags),pts))
  elif v.is_relation() and (v.tags.get('natural')=='water' or v.tags.get('waterway')=='riverbank'):
   water.extend([m.ref for m in v.members if m.type=='w' and m.role=='outer'])
 with open(cache,'wb') as g:pickle.dump([ways,nodes,trees,water],g)
else:
 with open(cache,'rb') as g:ways,nodes,trees,water=pickle.load(g)
print('extracted',len(ways),len(nodes),len(trees),len(water))
def waterpolys():
 out=[]
 for a in osm.FileProcessor(str(src)).with_areas().with_filter(osm.filter.TagFilter(('natural','water'))):
  if not a.is_area():continue
  for ring in a.outer_rings():
   points=[proj(n.lon,n.lat) for n in ring]
   if len(points)>3 and any(inside(*p,300) for p in points):
    out.append((points,[[proj(n.lon,n.lat) for n in hole] for hole in a.inner_rings(ring)]))
 return out
src=sys.argv[1] if __name__=='__main__' and len(sys.argv)>1 else folder/'berlin.osm.pbf'
wet=folder/'water.cache'
if not wet.exists():
 with open(wet,'wb') as g:pickle.dump(waterpolys(),g)
lakes=pickle.loads(wet.read_bytes())

complexfile=folder/'surfaces.cache'
if not complexfile.exists():
 surfaces=[]
 for a in osm.FileProcessor(str(src)).with_areas().with_filter(osm.filter.KeyFilter('building','landuse','leisure','natural','tourism')):
  if not a.is_area() or a.from_way():continue
  t=dict(a.tags)
  if t.get('tourism')=='zoo':t['leisure']='park'
  for ring in a.outer_rings():
   if not any(inside(*proj(n.lon,n.lat),230) for n in ring):continue
   r=[(n.ref,*proj(n.lon,n.lat)) for n in ring]
   if len(r)>3:surfaces.append((-a.id,t,r))
 complexfile.write_bytes(pickle.dumps(surfaces))
additions=pickle.loads(complexfile.read_bytes())
ways.extend(additions)
print('extra areas',len(additions))
def dig(s,d):
 m=re.search(r'[0-9]+(?:[.,][0-9]+)?',s or '')
 return float(m[0].replace(',','.')) if m else d
def graph():
 roads=[];allpoints={}; use=Counter()
 for i,t,r in ways:
  road=t.get('highway','').replace('_link','')
  if road not in ['primary','secondary','tertiary','residential','living_street','unclassified']:continue
  if t.get('motorcar',t.get('motor_vehicle',t.get('vehicle',t.get('access')))) in ['private','no','bus','delivery','emergency','customers','permit','destination','agricultural']:continue
  if t.get('tunnel')=='yes' and math.dist(r[0][1:],r[-1][1:])>60 or t.get('area')=='yes':continue
  if t.get('oneway')=='-1':r=r[::-1]
  one=t.get('oneway') in ('yes','true','1','-1') or t.get('junction')=='roundabout'
  rank={'primary':3,'secondary':2,'tertiary':1}.get(road,0)
  speed=round(dig(t.get('maxspeed'),10 if road=='living_street' else 50 if rank else 30))
  lane=int(max(1 if one else 2,min(6,dig(t.get('lanes'),1 if one else 2))))
  tag=(t.get('name',t.get('ref','')),lane if one else -lane,min(speed,80),rank,int(t.get('bridge','no')!='no'))
  roads.append((r,tag))
  for j,(n,x,z) in enumerate(r):
   allpoints[n]=(x,z)
   use[n]+=2 if j in (0,len(r)-1) else 1
 G=nx.DiGraph()
 seg=[]
 flags={n:1 if t.get('highway')=='traffic_signals' or t.get('crossing')=='traffic_signals' else 2 if t.get('crossing') in ['marked','zebra','uncontrolled'] or t.get('crossing:markings')=='zebra' else 0 for n,t in nodes.items()}
 for r,tag in roads:
  k=0
  for i in range(1,len(r)):
   if use[r[i][0]]==1 and not flags.get(r[i][0]):continue
   path=r[k:i+1]
   if i-k>1:
    loc={t[1:]:t[0] for t in path}
    pts=[(loc[p],*p) for p in sh.LineString([t[1:] for t in path]).simplify(.32).coords]
    pts[0]=path[0];pts[-1]=path[-1]
    path=pts
   for (u,x,z),(v,xx,zz) in zip(path,path[1:]):
    if not inside(x,z) or not inside(xx,zz) or u==v:continue
    distance=math.hypot(x-xx,z-zz)
    if distance<.1:continue
    G.add_edge(u,v,weight=distance)
    if tag[1]<0:G.add_edge(v,u,weight=distance)
    seg.append((u,v,tag))
   k=i
 keep=max(nx.strongly_connected_components(G),key=len)
 used={};names={};links=[];total=0
 for u,v,tag in seg:
  if u in keep and v in keep:
   links.append([used.setdefault(u,len(used)),used.setdefault(v,len(used)),names.setdefault(tag[0],len(names)),*tag[1:]])
   total+=math.dist(allpoints[u],allpoints[v])
 print('network',len(keep),len(links),round(total/1000,2),'km',len(names),'names')
 return dict(nodes=[[*allpoints[n],flags.get(n,0)] for n in used],roads=links,names=list(names),meters=round(total))
def shape(p,tol):
 return [[round(x,1),round(z,1)] for x,z in list(p.simplify(tol).exterior.coords)[:-1]]
def area():
 bldg=[];green=[];river=[];paths=[]
 seed=random.Random(286)
 for p,holes in lakes:
  poly=sh.Polygon(p,holes).buffer(0).intersection(sh.box(-4560,-1760,3650,2020))
  for q in sh.get_parts(poly):
   if q.area>50:river.append([shape(q,1.3)]+[shape(sh.Polygon(h),1.3) for h in q.interiors if sh.Polygon(h).area>60])
 for i,t,r in ways:
  if len(r)<4 or r[0][0]!=r[-1][0]:continue
  v=[p[1:] for p in r]
  if t.get('building','no') not in ['no','roof','carport','bridge','construction','kiosk','garage','shed']:
   poly=sh.Polygon(v)
   if poly.area<56:continue
   x,z=poly.centroid.coords[0]
   if not inside(x,z,245):continue
   defh=22 if poly.area>410 else 15 if poly.area>170 else 7
   height=dig(t.get('height'),dig(t.get('building:levels'),0)*3.35 or defh+seed.uniform(-3,4))
   if height<3:continue
   style={'apartments':1,'residential':1,'house':1,'office':2,'commercial':2,'retail':2,'hotel':2,'church':3,'university':3,'public':3,'civic':3,'museum':3,'train_station':4,'industrial':4}.get(t.get('building'),0)
   pts=shape(poly,1.1)
   if len(pts)>=3:bldg.append([round(height),style,pts])
  elif t.get('natural') in ['wood','scrub','grassland','heath'] or t.get('leisure') in ['park','garden','pitch'] or t.get('landuse') in ['grass','forest','meadow','recreation_ground','village_green','cemetery']:
   poly=sh.Polygon(v)
   if poly.area<58 or poly.area>6000000:continue
   pts=shape(poly,.9)
   if len(pts)>=3:green.append(pts)
 return dict(buildings=bldg,parks=green,water=river)
if __name__=='__main__':
 d=graph()
 d.update(origin=origin,bounds=[-4110,-1310,3200,1570],**area(),trees=[list(p) for p in trees],credit='© OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright',source='https://download.geofabrik.de/europe/germany/berlin/berlin-261224.osm.pbf')
 print({k:len(v) if type(v)==list else v for k,v in d.items()})
 Path('data/berlin.json').write_text(json.dumps(d,separators=(',',':'),ensure_ascii=False))
