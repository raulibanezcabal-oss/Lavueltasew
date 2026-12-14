#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
xml2altimetria.py - LaVuelta2026 - P3, Ejercicio 3

Genera el perfil altimetrico (altimetria.svg) de la etapa a partir de
etapaEsquema.xml.

 - Los datos (distancias y altitudes) se obtienen mediante expresiones XPath.
 - El programa es totalmente orientado a objetos: todas las funciones son metodos.
 - El perfil es una poligonal cuyos vertices son los puntos de la etapa; se
   cierra por el suelo y se rellena.

Uso:  python xml2altimetria.py etapaEsquema.xml altimetria.svg
"""

import math
import sys
from xml.sax.saxutils import escape

from lxml import etree


class Svg:
    """Escribe un archivo SVG: cabecera, lineas, poligonos, textos y cierre."""

    def __init__(self, nombre_archivo, ancho, alto):
        self.fichero = open(nombre_archivo, "w", encoding="utf-8")
        self.ancho = ancho
        self.alto = alto

    def escribir_cabecera(self):
        self.fichero.write('<?xml version="1.0" encoding="UTF-8"?>\n')
        self.fichero.write(
            '<svg xmlns="http://www.w3.org/2000/svg" version="1.1" '
            'width="%d" height="%d" viewBox="0 0 %d %d">\n'
            % (self.ancho, self.alto, self.ancho, self.alto)
        )
        self.fichero.write('  <rect width="100%" height="100%" fill="white"/>\n')

    def escribir_linea(self, x1, y1, x2, y2, color="#999999", grosor=1, discontinua=False):
        trazo = ' stroke-dasharray="4,4"' if discontinua else ""
        self.fichero.write(
            '  <line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="%s" '
            'stroke-width="%s"%s/>\n' % (x1, y1, x2, y2, color, grosor, trazo)
        )

    def escribir_poligono(self, puntos, relleno, borde="none"):
        lista = " ".join("%.1f,%.1f" % p for p in puntos)
        self.fichero.write(
            '  <polygon points="%s" fill="%s" stroke="%s"/>\n' % (lista, relleno, borde)
        )

    def escribir_polilinea(self, puntos, color, grosor):
        lista = " ".join("%.1f,%.1f" % p for p in puntos)
        self.fichero.write(
            '  <polyline points="%s" fill="none" stroke="%s" stroke-width="%s" '
            'stroke-linejoin="round"/>\n' % (lista, color, grosor)
        )

    def escribir_circulo(self, x, y, radio, relleno):
        self.fichero.write(
            '  <circle cx="%.1f" cy="%.1f" r="%s" fill="%s" stroke="black" '
            'stroke-width="1"/>\n' % (x, y, radio, relleno)
        )

    def escribir_texto(self, x, y, texto, tamano=12, ancla="start", rotacion=0,
                       negrita=False, color="#222222"):
        giro = ' transform="rotate(%d %.1f %.1f)"' % (rotacion, x, y) if rotacion else ""
        peso = ' font-weight="bold"' if negrita else ""
        self.fichero.write(
            '  <text x="%.1f" y="%.1f" font-family="Arial, sans-serif" font-size="%s" '
            'text-anchor="%s" fill="%s"%s%s>%s</text>\n'
            % (x, y, tamano, ancla, color, peso, giro, escape(texto))
        )

    def escribir_cierre(self):
        self.fichero.write("</svg>\n")
        self.fichero.close()


class Xml2Altimetria:
    """Lee etapaEsquema.xml con XPath y genera altimetria.svg."""

    ANCHO, ALTO = 1200, 560
    MARGEN_IZQ, MARGEN_DER, MARGEN_SUP, MARGEN_INF = 80, 90, 130, 70

    def __init__(self, archivo_xml, archivo_svg):
        self.archivo_xml = archivo_xml
        self.archivo_svg = archivo_svg
        self.raiz = None
        self.ns = None
        self.titulo = ""
        self.longitud = 0.0
        self.puntos = []      # dicts {nombre, distancia, altitud, tipo}

    # ---------- lectura del arbol DOM (XPath) ----------
    def leer_xml(self):
        try:
            self.raiz = etree.parse(self.archivo_xml).getroot()
        except (OSError, etree.XMLSyntaxError) as error:
            raise SystemExit("Error al leer %s: %s" % (self.archivo_xml, error))
        uri = self.raiz.nsmap.get(None)
        if uri is None:
            raise SystemExit("El elemento raiz no declara espacio de nombres por defecto "
                             "(se esperaba etapaEsquema.xml, no etapa.xml).")
        self.ns = {"uni": uri}

    def xpath(self, expresion, contexto=None):
        nodo = self.raiz if contexto is None else contexto
        return nodo.xpath(expresion, namespaces=self.ns)

    def texto(self, expresion, contexto=None, defecto=""):
        resultado = self.xpath(expresion + "/text()", contexto)
        return resultado[0].strip() if resultado else defecto

    def extraer_puntos(self):
        self.longitud = float(self.texto("/uni:etapa/uni:longitud", defecto="0"))
        self.titulo = "Etapa %s: %s - %s" % (
            self.texto("/uni:etapa/uni:numero"),
            self.texto("/uni:etapa/uni:salida"),
            self.texto("/uni:etapa/uni:meta"))

        self.puntos = [{
            "nombre": self.texto("/uni:etapa/uni:salida"), "distancia": 0.0, "tipo": "extremo",
            "altitud": float(self.texto("/uni:etapa/uni:coordenadas_salida/uni:altitud_coord", defecto="0")),
        }]
        for hito in self.xpath("/uni:etapa/uni:hitos/uni:hito"):
            self.puntos.append({
                "nombre": self.texto("uni:nombre_hito", hito, "Hito"),
                "distancia": float(self.texto("uni:distancia_salida", hito, "0")),
                "altitud": float(self.texto("uni:coordenadas_hito/uni:altitud_coord", hito, "0")),
                "tipo": "hito",
            })
        for punto in self.xpath("/uni:etapa/uni:puntos_anonimos/uni:punto_anonimo"):
            self.puntos.append({
                "nombre": self.texto("uni:nombre_punto", punto, ""),
                "distancia": float(self.texto("uni:distancia_salida", punto, "0")),
                "altitud": float(self.texto("uni:coordenadas_punto/uni:altitud_coord", punto, "0")),
                "tipo": "anonimo",
            })
        self.puntos.append({
            "nombre": self.texto("/uni:etapa/uni:meta"), "distancia": self.longitud, "tipo": "extremo",
            "altitud": float(self.texto("/uni:etapa/uni:coordenadas_meta/uni:altitud_coord", defecto="0")),
        })
        self.puntos.sort(key=lambda p: p["distancia"])

    # ---------- escala ----------
    @staticmethod
    def paso_adecuado(rango, divisiones):
        """Paso 'redondo' (1, 2, 5 x 10^n) para dividir el rango en ~divisiones."""
        bruto = rango / float(divisiones)
        potencia = 10 ** math.floor(math.log10(bruto))
        for factor in (1, 2, 5, 10):
            if factor * potencia >= bruto:
                return factor * potencia
        return 10 * potencia

    def preparar_escala(self):
        self.x0, self.x1 = self.MARGEN_IZQ, self.ANCHO - self.MARGEN_DER
        self.y_techo, self.y_suelo = self.MARGEN_SUP, self.ALTO - self.MARGEN_INF
        altitud_max = max(p["altitud"] for p in self.puntos)
        self.paso_alt = self.paso_adecuado(altitud_max * 1.15, 6)
        self.alt_max = math.ceil(altitud_max * 1.15 / self.paso_alt) * self.paso_alt
        self.paso_km = self.paso_adecuado(self.longitud, 10)

    def x(self, km):
        return self.x0 + (km / self.longitud) * (self.x1 - self.x0)

    def y(self, altitud):
        return self.y_suelo - (altitud / self.alt_max) * (self.y_suelo - self.y_techo)

    # ---------- escritura del SVG ----------
    def escribir_svg(self):
        svg = Svg(self.archivo_svg, self.ANCHO, self.ALTO)
        svg.escribir_cabecera()
        svg.escribir_texto(self.ANCHO / 2, 32, self.titulo, tamano=22, ancla="middle", negrita=True)
        svg.escribir_texto(self.ANCHO / 2, 54, "Perfil altimétrico - %g km" % self.longitud,
                           tamano=14, ancla="middle", color="#555555")

        # rejilla horizontal y escala vertical (altitud)
        alt = 0
        while alt <= self.alt_max + 1e-9:
            y = self.y(alt)
            svg.escribir_linea(self.x0, y, self.x1, y, "#dddddd", 1)
            svg.escribir_texto(self.x0 - 8, y + 4, "%g" % alt, tamano=12, ancla="end")
            alt += self.paso_alt
        svg.escribir_texto(22, (self.y_techo + self.y_suelo) / 2, "Altitud (m)",
                           tamano=13, ancla="middle", rotacion=-90)

        # rejilla vertical y escala horizontal (distancia)
        km = 0.0
        while km <= self.longitud + 1e-9:
            x = self.x(km)
            svg.escribir_linea(x, self.y_techo, x, self.y_suelo, "#eeeeee", 1)
            svg.escribir_texto(x, self.y_suelo + 20, "%g" % km, tamano=12, ancla="middle")
            km += self.paso_km
        svg.escribir_texto((self.x0 + self.x1) / 2, self.ALTO - 18, "Distancia (km)",
                           tamano=13, ancla="middle")

        # perfil: poligono cerrado por el suelo (relleno) + polilinea
        vertices = [(self.x(p["distancia"]), self.y(p["altitud"])) for p in self.puntos]
        suelo = [(vertices[-1][0], self.y_suelo), (vertices[0][0], self.y_suelo)]
        svg.escribir_poligono(vertices + suelo, "#b7d8f2")
        svg.escribir_polilinea(vertices, "#1f5f99", 3)

        # marcas y rotulos verticales de cada punto
        for p, (x, y) in zip(self.puntos, vertices):
            color = {"extremo": "red", "hito": "blue", "anonimo": "gold"}[p["tipo"]]
            svg.escribir_linea(x, y, x, self.y_suelo, "#7a9cbc", 1, discontinua=True)
            svg.escribir_circulo(x, y, 5, color)
            if p["nombre"]:
                svg.escribir_texto(x + 4, y - 10, "%s (%g m)" % (p["nombre"], p["altitud"]),
                                   tamano=11, rotacion=-60,
                                   negrita=p["tipo"] != "anonimo")

        # ejes
        svg.escribir_linea(self.x0, self.y_techo, self.x0, self.y_suelo, "black", 1.5)
        svg.escribir_linea(self.x0, self.y_suelo, self.x1, self.y_suelo, "black", 1.5)
        svg.escribir_cierre()

    def ejecutar(self):
        self.leer_xml()
        self.extraer_puntos()
        self.preparar_escala()
        self.escribir_svg()
        print("Generado %s con %d puntos." % (self.archivo_svg, len(self.puntos)))


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print("Uso: python xml2altimetria.py etapaEsquema.xml altimetria.svg")
    else:
        Xml2Altimetria(sys.argv[1], sys.argv[2]).ejecutar()
