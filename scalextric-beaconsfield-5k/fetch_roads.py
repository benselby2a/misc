"""Fetch extra OSM street geometry (Nominatim) for the faint background map -> data/roads.json"""
import json,urllib.request,urllib.parse,time
VB="-0.668,51.590,-0.618,51.618"
terms=["road","avenue","close","lane","drive","way","gardens","crescent","place","end","rise","grove","walk","hill","green","court","square","path","view","field","wood","common","a40","a355","railway"]
_old=["road","avenue","close","lane","drive","way","street","gardens","crescent","place","end","rise","grove","walk","hill","park","green","court","row","square","mews","terrace","path","gate","view","field","wood","common","a40","a355","m40","railway"]
seen={};ex=[]
for t in terms:
    ex=[]
    for page in range(4):
        q={"q":t+", Beaconsfield","format":"json","limit":40,"polygon_geojson":1,"viewbox":VB,"bounded":1}
        if ex:q["exclude_place_ids"]=",".join(ex)
        try:
            d=json.load(urllib.request.urlopen(urllib.request.Request("https://nominatim.openstreetmap.org/search?"+urllib.parse.urlencode(q),headers={"User-Agent":"route-map-hobby/1.0"}),timeout=25))
        except Exception as e:
            print(t,'ERR',e);break
        time.sleep(1.1)
        if not d:break
        for x in d:
            ex.append(str(x['place_id']))
            if x['class'] in('highway','railway') and x['geojson']['type']=='LineString':
                seen[x['osm_id']]={'n':x.get('name',''),'k':x['class'],'t':x['type'],'c':x['geojson']['coordinates']}
        if len(d)<40:break
    print(t,len(seen),flush=True)
json.dump(list(seen.values()),open('data/roads.json','w'))
