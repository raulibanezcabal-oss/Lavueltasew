#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
xml2kml.py - LaVuelta2026 - P3, Ejercicio 2

Genera el archivo KML (planimetria) de la etapa a partir de etapaEsquema.xml.

 - Los datos se obtienen del arbol DOM mediante expresiones XPath (lxml).
 - El programa es totalmente orientado a objetos: todas las funciones son metodos.
 - Colores: rojo = salida y meta, verde = puertos de montana,
            azul = sprints intermedios, amarillo = puntos anonimos.

Uso:  python xml2kml.py etapaEsquema.xml etapa.kml
"""

import sys
from xml.sax.saxutils import escape

from lxml import etree


class Kml:
    """Escribe un archivo KML: prologo, estilos, puntos, linea y epilogo."""

    # Iconos estandar de Google Earth, uno por color
    ESTILOS = {
        "rojo":     "http://maps.google.com/mapfiles/kml/paddle/red-circle.png",
        "verde":    "http://maps.google.com/mapfiles/kml/paddle/grn-circle.png",
        "azul":     "http://maps.google.com/mapfiles/kml/paddle/blu-circle.png",
        "amarillo": "http://maps.google.com/mapfiles/kml/paddle/ylw-circle.png",
    }
    COLOR_LINEA = "ff00a5ff"   # KML usa aabbggrr -> naranja opaco
    ANCHO_LINEA = 4

    def __init__(self, nombre_archivo):
        self.fichero = open(nombre_archivo, "w", encoding="utf-8")

    def escribir_prologo(self, nombre_documento):
        self.fichero.write('<?xml version="1.0" encoding="UTF-8"?>\n')
        self.fichero.write('<kml xmlns="http://www.opengis.net/kml/2.2">\n')
        self.fichero.write("  <Document>\n")
        self.fichero.write("    <name>%s</name>\n" % escape(nombre_documento))
        for clave, icono in self.ESTILOS.items():
            self.fichero.write(
                '    <Style id="%s">\n'
                "      <IconStyle><scale>1.1</scale><Icon><href>%s</href></Icon></IconStyle>\n"
                "    </Style>\n" % (clave, icono)
            )
        self.fichero.write(
            '    <Style id="ruta">\n'
            "      <LineStyle><color>%s</color><width>%d</width></LineStyle>\n"
            "    </Style>\n" % (self.COLOR_LINEA, self.ANCHO_LINEA)
        )

    def escribir_punto(self, nombre, descripcion, lon, lat, alt, estilo):
        self.fichero.write(
            "    <Placemark>\n"
            "      <name>%s</name>\n"
            "      <description>%s</description>\n"
            "      <styleUrl>#%s</styleUrl>\n"
            "      <Point><coordinates>%s,%s,%s</coordinates></Point>\n"
            "    </Placemark>\n" % (escape(nombre), escape(descripcion), estilo, lon, lat, alt)
        )

    def escribir_linea(self, nombre, coordenadas):
        """coordenadas: lista de tuplas (lon, lat, alt) en orden de recorrido."""
        texto = " ".join("%s,%s,%s" % c for c in coordenadas)
        self.fichero.write(
            "    <Placemark>\n"
            "      <name>%s</name>\n"
            "      <styleUrl>#ruta</styleUrl>\n"
            "      <LineString>\n"
            "        <tessellate>1</tessellate>\n"
            "        <coordinates>%s</coordinates>\n"
            "      </LineString>\n"
            "    </Placemark>\n" % (escape(nombre), texto)
        )

    def escribir_epilogo(self):
        self.fichero.write("  </Document>\n</kml>\n")
        self.fichero.close()


class Xml2Kml:
    """Lee etapaEsquema.xml con XPath y genera etapa.kml."""

    MAX_PUNTOS_ANONIMOS = 30

    def __init__(self, archivo_xml, archivo_kml):
        self.archivo_xml = archivo_xml
        self.archivo_kml = archivo_kml
        self.raiz = None
        self.ns = None
        self.puntos = []        # lista de dicts, ordenada por distancia a la salida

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

    def coordenadas(self, ruta_nodo, contexto=None):
        """Devuelve (lon, lat, alt) del nodo de coordenadas indicado por XPath."""
        base = ruta_nodo + "/uni:"
        return (self.texto(base + "longitud_coord", contexto),
                self.texto(base + "latitud_coord", contexto),
                self.texto(base + "altitud_coord", contexto))

    def extraer_puntos(self):
        """Construye la lista de puntos de la etapa ordenada por distancia."""
        longitud = float(self.texto("/uni:etapa/uni:longitud", defecto="0"))
        salida = self.texto("/uni:etapa/uni:salida", defecto="Salida")
        meta = self.texto("/uni:etapa/uni:meta", defecto="Meta")

        self.puntos = [
            {"nombre": "Salida: " + salida, "distancia": 0.0, "estilo": "rojo",
             "coord": self.coordenadas("/uni:etapa/uni:coordenadas_salida")},
        ]

        for hito in self.xpath("/uni:etapa/uni:hitos/uni:hito"):
            tipo = self.texto("uni:tipo_hito", hito)
            nombre = self.texto("uni:nombre_hito", hito, defecto="Hito")
            self.puntos.append({
                "nombre": "%s: %s" % (tipo, nombre) if tipo else nombre,
                "distancia": float(self.texto("uni:distancia_salida", hito, "0")),
                "estilo": self.estilo_hito(tipo),
                "coord": self.coordenadas("uni:coordenadas_hito", hito),
            })

        anonimos = self.xpath("/uni:etapa/uni:puntos_anonimos/uni:punto_anonimo")
        if len(anonimos) > self.MAX_PUNTOS_ANONIMOS:
            print("Aviso: hay %d puntos anonimos; el enunciado limita a 20-30." % len(anonimos))
        for punto in anonimos:
            self.puntos.append({
                "nombre": self.texto("uni:nombre_punto", punto, defecto="Punto de paso"),
                "distancia": float(self.texto("uni:distancia_salida", punto, "0")),
                "estilo": "amarillo",
                "coord": self.coordenadas("uni:coordenadas_punto", punto),
            })

        self.puntos.append(
            {"nombre": "Meta: " + meta, "distancia": longitud, "estilo": "rojo",
             "coord": self.coordenadas("/uni:etapa/uni:coordenadas_meta")}
        )
        self.puntos.sort(key=lambda p: p["distancia"])

    @staticmethod
    def estilo_hito(tipo):
        """Puertos -> verde, sprints -> azul (por el texto del tipo de hito)."""
        t = tipo.lower()
        if "sprint" in t:
            return "azul"
        if "puerto" in t or "categor" in t or "montan" in t:
            return "verde"
        return "azul"

    # ---------- escritura del KML ----------
    def escribir_kml(self):
        titulo = "Etapa %s: %s" % (self.texto("/uni:etapa/uni:numero"),
                                   self.texto("/uni:etapa/uni:nombre"))
        kml = Kml(self.archivo_kml)
        kml.escribir_prologo(titulo)
        for p in self.puntos:
            lon, lat, alt = p["coord"]
            descripcion = "km %.1f - altitud %s m" % (p["distancia"], alt)
            kml.escribir_punto(p["nombre"], descripcion, lon, lat, alt, p["estilo"])
        kml.escribir_linea("Recorrido de la etapa", [p["coord"] for p in self.puntos])
        kml.escribir_epilogo()

    def ejecutar(self):
        self.leer_xml()
        self.extraer_puntos()
        self.escribir_kml()
        print("Generado %s con %d puntos." % (self.archivo_kml, len(self.puntos)))


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print("Uso: python xml2kml.py etapaEsquema.xml etapa.kml")
    else:
        Xml2Kml(sys.argv[1], sys.argv[2]).ejecutar()
