#!/usr/bin/env python3
"""Fabrique les présentations PowerPoint du kit (français, et arabe de droite à gauche) : presentation.py <données.json>
Les données (textes, captures, code QR) sont préparées par outils/kit/presentation.js ; ce script ne contient aucun texte commercial."""
import json
import sys
from copy import deepcopy

from lxml import etree
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Emu, Inches, Pt
from PIL import Image

A_NS = "http://schemas.openxmlformats.org/drawingml/2006/main"
LARGEUR, HAUTEUR = Inches(13.333), Inches(7.5)


def rgb(h):
    h = h.lstrip("#")
    return RGBColor(int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


class Deck:
    def __init__(self, d):
        self.d, self.rtl = d, d["langue"] == "ar"
        self.prs = Presentation()
        self.prs.slide_width, self.prs.slide_height = LARGEUR, HAUTEUR
        self.c, self.sombre, self.clair = rgb(d["couleur"]), rgb(d["sombre"]), rgb(d["clair"])
        self.police = "Arial" if self.rtl else "Calibri"

    # ---------- primitives ----------
    def x(self, gauche, largeur):
        """Position horizontale, miroir en arabe."""
        return Inches(13.333 - gauche - largeur) if self.rtl else Inches(gauche)

    def forme(self, s, g, h, l, ha, couleur, rond=0.08, ligne=None):
        f = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if rond else MSO_SHAPE.RECTANGLE, self.x(g, l), Inches(h), Inches(l), Inches(ha))
        if rond:
            f.adjustments[0] = rond
        f.fill.solid(); f.fill.fore_color.rgb = couleur
        if ligne is None:
            f.line.fill.background()
        else:
            f.line.color.rgb = ligne; f.line.width = Pt(1)
        f.shadow.inherit = False
        return f

    def texte(self, s, g, h, l, ha, paragraphes, taille=18, couleur=None, gras=False, ancre=MSO_ANCHOR.TOP, interligne=1.1, espace=6, forme=None):
        """paragraphes : liste de str ou de (str, {taille, gras, couleur, puce})."""
        zone = forme or s.shapes.add_textbox(self.x(g, l), Inches(h), Inches(l), Inches(ha))
        tf = zone.text_frame; tf.word_wrap = True; tf.vertical_anchor = ancre
        tf.margin_left = tf.margin_right = Inches(0.05); tf.margin_top = tf.margin_bottom = Inches(0.03)
        premier = True
        for p_ in paragraphes:
            t, o = (p_, {}) if isinstance(p_, str) else p_
            p = tf.paragraphs[0] if premier else tf.add_paragraph(); premier = False
            p.line_spacing = interligne; p.space_after = Pt(o.get("espace", espace))
            if self.rtl:
                p.alignment = PP_ALIGN.RIGHT; p._p.get_or_add_pPr().set("rtl", "1")
            else:
                p.alignment = o.get("align", PP_ALIGN.LEFT)
            if o.get("puce"):
                pPr = p._p.get_or_add_pPr(); pPr.set("marL", str(int(Inches(0.3)))); pPr.set("indent", str(-int(Inches(0.3))))
                bu = etree.SubElement(pPr, "{%s}buChar" % A_NS); bu.set("char", "•")
            r = p.add_run(); r.text = t
            r.font.size = Pt(o.get("taille", taille)); r.font.bold = o.get("gras", gras); r.font.name = self.police
            r.font.color.rgb = o.get("couleur", couleur or rgb("#1d2733"))
            rPr = r._r.get_or_add_rPr()
            if self.rtl:
                rPr.set("lang", "ar-DZ")
                cs = etree.SubElement(rPr, "{%s}cs" % A_NS); cs.set("typeface", "Arial")
        return zone

    def image(self, s, chemin, g, h, l, ha, cadre=True):
        """Place la capture dans un cadre l × ha (recadrée en haut si trop haute)."""
        w0, h0 = Image.open(chemin).size
        ratio_cadre, ratio_img = l / ha, w0 / h0
        if cadre:
            self.forme(s, g - 0.06, h - 0.06, l + 0.12, ha + 0.12, rgb("#ffffff"), rond=0.02, ligne=rgb("#cfd6dd"))
        pic = s.shapes.add_picture(chemin, self.x(g, l), Inches(h), width=Inches(l))
        if ratio_img < ratio_cadre:           # image plus haute que le cadre : on coupe le bas
            visible = ratio_img / ratio_cadre
            pic.crop_bottom = 1 - visible; pic.height = Inches(ha)
        else:                                  # image plus large : on la centre en hauteur
            pic.top = Inches(h + (ha - l / ratio_img) / 2)
        return pic

    def fond(self, s, couleur):
        s.background.fill.solid(); s.background.fill.fore_color.rgb = couleur

    def diapo(self, notes=""):
        s = self.prs.slides.add_slide(self.prs.slide_layouts[6])
        if notes:
            s.notes_slide.notes_text_frame.text = notes
        return s

    def titre(self, s, texte, g=0.7, l=11.9, h=0.45):
        self.texte(s, g, h, l, 0.9, [texte], taille=32, couleur=self.sombre, gras=True)
        self.forme(s, g + (0 if not self.rtl else l - 1.0), h + 0.95, 1.0, 0.07, self.c, rond=0)

    def pied(self, s, n):
        self.texte(s, 0.7, 7.05, 9, 0.3, [f"{self.d['nom']} — {self.d['signature']}"], taille=10, couleur=rgb("#7a8696"))
        self.texte(s, 12.0, 7.05, 0.7, 0.3, [str(n)], taille=10, couleur=rgb("#7a8696"))

    # ---------- diapositives ----------
    def couverture(self):
        d = self.d; s = self.diapo(d["notes"]["couverture"]); self.fond(s, self.sombre)
        self.forme(s, 0, 0, 13.333, 7.5, self.sombre, rond=0)
        self.texte(s, 0.8, 0.8, 6.2, 0.4, [d["nom"].upper()], taille=16, couleur=rgb("#cfe9f0"), gras=True)
        self.texte(s, 0.8, 1.5, 6.2, 3.0, [d["accroche"]], taille=40, couleur=rgb("#ffffff"), gras=True, interligne=1.05)
        self.texte(s, 0.8, 4.4, 6.0, 1.6, [d["sousTitre"]], taille=19, couleur=rgb("#e6f3f7"))
        self.texte(s, 0.8, 6.5, 6.0, 0.4, [d["presentation"]], taille=13, couleur=rgb("#cfe9f0"))
        self.image(s, d["hero"], 7.2, 1.2, 5.6, 5.1)

    def probleme(self, n):
        d = self.d; s = self.diapo(d["notes"]["probleme"])
        self.titre(s, d["problemeTitre"])
        self.forme(s, 0.7, 1.9, 11.9, 2.3, self.clair)
        self.texte(s, 1.1, 2.1, 11.1, 1.9, [d["probleme"]], taille=26, couleur=self.sombre, ancre=MSO_ANCHOR.MIDDLE, interligne=1.2)
        self.texte(s, 0.7, 4.6, 11.9, 1.2, [d["pourQui"]], taille=22)
        self.pied(s, n)

    def etapes(self, n):
        d = self.d; s = self.diapo(d["notes"]["etapes"])
        self.titre(s, d["commentTitre"])
        for i, (t, tx) in enumerate(d["etapes"]):
            g = 0.7 + i * 4.05
            self.forme(s, g, 2.0, 3.8, 3.6, self.clair)
            b = self.forme(s, g + 0.3, 2.3, 0.7, 0.7, self.c, rond=0.5)
            self.texte(s, 0, 0, 0.7, 0.7, [(str(i + 1), {"align": PP_ALIGN.CENTER})], taille=24, couleur=rgb("#ffffff"), gras=True, ancre=MSO_ANCHOR.MIDDLE, forme=b)
            self.texte(s, g + 0.3, 3.2, 3.2, 0.6, [t], taille=26, couleur=self.sombre, gras=True)
            self.texte(s, g + 0.3, 3.95, 3.2, 1.5, [tx], taille=18)
        self.pied(s, n)

    def point(self, i, n):
        d = self.d; p = d["points"][i]; s = self.diapo(d["notes"]["points"][i])
        b = self.forme(s, 0.7, 0.6, 0.8, 0.8, self.c, rond=0.5)
        self.texte(s, 0, 0, 0.8, 0.8, [(str(i + 1), {"align": PP_ALIGN.CENTER})], taille=28, couleur=rgb("#ffffff"), gras=True, ancre=MSO_ANCHOR.MIDDLE, forme=b)
        self.texte(s, 1.75, 0.55, 4.4, 2.2, [p["titre"]], taille=30, couleur=self.sombre, gras=True, ancre=MSO_ANCHOR.MIDDLE, interligne=1.05)
        self.texte(s, 0.7, 3.0, 5.4, 3.4, [p["texte"]], taille=20, interligne=1.25)
        self.image(s, p["image"], 6.5, 0.7, 6.2, 5.8)
        self.pied(s, n)

    def profils(self, n):
        d = self.d; s = self.diapo(d["notes"]["profils"])
        self.titre(s, d["profilsTitre"])
        for i, (t, tx) in enumerate(d["roles"]):
            g = 0.7 + i * 4.05
            self.forme(s, g, 2.0, 3.8, 3.4, self.clair)
            self.texte(s, g + 0.3, 2.3, 3.2, 0.7, [t], taille=26, couleur=self.sombre, gras=True)
            self.texte(s, g + 0.3, 3.2, 3.2, 2.0, [tx], taille=19)
        self.texte(s, 0.7, 5.8, 11.9, 0.9, [d["securite"]], taille=16, couleur=rgb("#4a5565"))
        self.pied(s, n)

    def versions(self, n):
        d = self.d; s = self.diapo(d["notes"]["versions"])
        self.titre(s, d["deploiementTitre"])
        for i, (t, tx) in enumerate(d["versions"]):
            g = 0.7 + i * 4.05
            self.forme(s, g, 2.0, 3.8, 3.0, self.clair)
            self.texte(s, g + 0.3, 2.3, 3.2, 1.0, [t], taille=22, couleur=self.sombre, gras=True)
            self.texte(s, g + 0.3, 3.5, 3.2, 1.4, [tx], taille=18)
        self.texte(s, 0.7, 5.5, 11.9, 0.8, [d["langues"]], taille=18)
        self.pied(s, n)

    def contact(self, n):
        d = self.d; s = self.diapo(d["notes"]["contact"]); self.fond(s, self.sombre)
        self.texte(s, 0.8, 0.9, 7.0, 1.3, [d["essai"]], taille=38, couleur=rgb("#ffffff"), gras=True, interligne=1.05)
        self.texte(s, 0.8, 2.5, 6.6, 1.4, [d["essaiTexte"]], taille=20, couleur=rgb("#e6f3f7"))
        self.texte(s, 0.8, 4.2, 6.6, 2.0, [(d["signature"], {"taille": 24, "gras": True}), (d["tel"], {"taille": 30, "gras": True}), (d["email"], {"taille": 20})], couleur=rgb("#ffffff"))
        self.forme(s, 8.4, 1.0, 4.2, 4.2, rgb("#ffffff"), rond=0.05)
        s.shapes.add_picture(d["qr"], self.x(8.6, 3.8), Inches(1.2), width=Inches(3.8))
        self.texte(s, 8.4, 5.45, 4.2, 1.0, [(d["appelez"], {"align": PP_ALIGN.CENTER})], taille=14, couleur=rgb("#e6f3f7"))

    def fabriquer(self, sortie):
        n = 1
        self.couverture()
        n += 1; self.probleme(n); n += 1; self.etapes(n)
        for i in range(len(self.d["points"])):
            n += 1; self.point(i, n)
        n += 1; self.profils(n); n += 1; self.versions(n)
        self.contact(n + 1)
        self.prs.save(sortie)


if __name__ == "__main__":
    donnees = json.load(open(sys.argv[1], encoding="utf-8"))
    for d in donnees:
        Deck(d).fabriquer(d["sortie"])
        print(d["sortie"])
