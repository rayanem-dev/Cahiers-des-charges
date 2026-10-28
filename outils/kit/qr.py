#!/usr/bin/env python3
"""Fabrique un code QR en PNG : qr.py <texte> <fichier.png> [couleur]"""
import sys
import qrcode
from qrcode.constants import ERROR_CORRECT_M

texte, sortie = sys.argv[1], sys.argv[2]
couleur = sys.argv[3] if len(sys.argv) > 3 else "#000000"
qr = qrcode.QRCode(error_correction=ERROR_CORRECT_M, box_size=12, border=2)
qr.add_data(texte)
qr.make(fit=True)
qr.make_image(fill_color=couleur, back_color="white").save(sortie)
