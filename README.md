# The Base: sección "Arma tu pack"

La clienta combina productos de una colección y recibe descuento por cantidad (3+ unidades 15%, 5+ unidades 20%).

## Archivos

| Archivo | Va en el tema en |
|---|---|
| `sections/arma-tu-pack.liquid` | `sections/` |
| `assets/arma-tu-pack.css` y `assets/arma-tu-pack.js` | `assets/` |
| `templates/page.arma-tu-pack-*.json` | `templates/` |

## Instalación (en una copia del tema, no en el publicado)

1. Duplicar el tema publicado y subir los archivos a la copia.
2. Crear tres páginas (Calzones, Tops, Polos) y asignarles las plantillas `arma-tu-pack-calzones`, `arma-tu-pack-tops` y `arma-tu-pack-polos`.
3. En el editor del tema, elegir la colección de cada pack. La de Polos debe incluir hombre y mujer. La sección muestra hasta 50 productos.
4. Crear en Shopify, por cada colección, dos descuentos automáticos de "importe de descuento en productos" con cantidad mínima de artículos: 3 unidades 15% y 5 unidades 20%. Shopify aplica el mayor.

La sección solo muestra el precio estimado. El descuento real lo aplican los descuentos automáticos, así que cantidades y porcentajes deben coincidir con los de la sección.
