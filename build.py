sh=open('shell.html').read()
js=open('sim.js').read()+"\n"+open('ui.js').read()+"\n"+open('bar_base.js').read()+"\n"+open('bar.js').read()+"\n"+open('legend.js').read()+"\n"+open('tut.js').read()+"\n"+open('loop.js').read()
open('index.html','w').write(sh.replace('/*SCRIPT*/',js))
open('/tmp/main2.js','w').write('{'+js+"\nglobal.__={get G(){return G},render,barFrame,buf,P,addDec,setPage(v){page=v;dirty=true;},get view(){return view},drawNotif,vDec,vMap,vSys,vTroops,vRes,set zs(v){zoomSys=v}};\n}")
