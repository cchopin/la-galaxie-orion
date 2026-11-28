"""Assemble index.html : un seul fichier autonome, les sources concatenees a la place de /*SCRIPT*/.
sim.js est aussi un module ES : son bloc d'export est retire, la page le charge comme un script classique."""
import re

SOURCES = ["sim.js", "ui.js", "bar_base.js", "bar.js", "legend.js", "tut.js", "loop.js"]
EXPORTS = re.compile(r"/\*EXPORTS-START.*?/\*EXPORTS-END\*/\n?", re.S)


def lire(nom):
    with open(nom, encoding="utf-8") as f:
        return EXPORTS.sub("", f.read())


script = "\n".join(lire(nom) for nom in SOURCES)
with open("shell.html", encoding="utf-8") as f:
    page = f.read().replace("/*SCRIPT*/", script)
with open("index.html", "w", encoding="utf-8") as f:
    f.write(page)
