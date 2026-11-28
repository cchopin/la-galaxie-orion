sh=open('shell.html').read()
js=open('sim.js').read()+"\n"+open('ui.js').read()+"\n"+open('bar_base.js').read()+"\n"+open('bar.js').read()+"\n"+open('legend.js').read()+"\n"+open('tut.js').read()+"\n"+open('loop.js').read()
open('index.html','w').write(sh.replace('/*SCRIPT*/',js))
