<?php
//Declarar el uso estricto de tipos
declare(strict_types=1);
//Cargar controladorClasificaciones.php
require_once 'controladorAdmin.php';
//Crear instancia de la clase ControladorClasificaciones
$controlador = new ControladorAdmin();
//Invocar al metodo para obtener el contenido completo que se incorpora a <main> de Clasificaciones
$contenidoMain = $controlador->obtenerContenidoMain();
?>

<!DOCTYPE HTML>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>LaVuelta2026: Administración</title>

    <meta name="author" content="Raúl Ibáñez Cabal">
    <meta name="description" content="Zona privada de administración de la base de datos de LaVuelta2026">
    
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <!-- COMPROBAR 
          ENLACES -->
    <link rel="icon" href="../multimedia/favicon.ico">
    <link rel="stylesheet" type="text/css" href="../estilo/estilo.css">
    <link rel="stylesheet" type="text/css" href="../estilo/layout.css">

    <script src="../js/buscador.js" defer></script>
    <script src="../js/menu.js" defer></script>
</head>

<body>

<header>
        <h1><a href="../index.html">LaVuelta2026</a></h1>
        <button type="button" aria-label="Abrir menú de navegación" aria-expanded="false">☰</button>
        <nav>
            <a href="../index.html" title="Página principal de LaVuelta2026">Inicio</a>
            <a href="../ciclista.html" title="Información sobre los ciclistas participantes">Ciclista</a>
            <a href="../equipo.html" title="Información sobre los equipos de la competición">Equipo</a>
            <a href="../etapa.html" title="Información detallada de las etapas">Etapa</a>
            <a href="../meteorologia.html" title="Información meteorológica de la carrera">Meteorología</a>
            <a href="../clasificaciones.php" title="Clasificaciones generales y por etapas">Clasificaciones</a>
            <a href="../juegos.html" title="Zona de juegos interactivos de LaVuelta2026">Juegos</a>
            <a href="../ayuda.html" title="Página de ayuda y soporte del sitio web">Ayuda</a>
        </nav>
    </header>



<nav aria-label="migas">
    <ol>
        <li><a href="../index.html" title="Ir a la página principal">Inicio</a></li>
        <li>>></li>
        <li>Admin</li>
    </ol>
</nav>

<!-- Herramientas -->
<div>
    <search aria-label="Buscador">
            <label for="busqueda"><img src="../multimedia/buscador.png" alt="icono lupa" /></label>
            <input type="search" id="busqueda" aria-label="Buscar" placeholder="Buscar…" />
        </search>
        <a href="php/admin.php" aria-current="page" title="Acceso a la zona de administración"><img src="../multimedia/admin.png" alt="icono admin" width="16" height="16"> Admin</a>
</div>

<main>
    <?= $contenidoMain ?>
</main>

<footer>
        <p>Raúl Ibáñez Cabal</p>
        <address>
            <a href="mailto:UO300736@uniovi.es" title="Correo de contacto del autor">UO300736@uniovi.es</a>
        </address>
    </footer>

</body>
</html>
