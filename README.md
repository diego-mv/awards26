# Premios Fin de Año

Web de votación para la junta. HTML sin framework, dos funciones en Vercel y un almacén privado de Vercel Blob.

## Desplegar
Cada push a `main` se despliega solo en Vercel (proyecto `awards26`).
Los datos (personas, fotos, votos, contraseña) viven en Vercel Blob, no en el código: desplegar no los toca.

## Probar (antes de cargar a tu gente)
```bash
node prueba.mjs https://TU-URL.vercel.app TU_CLAVE
```
Hace 12 votos a la vez, dobles votos, fotos y borrados, y deja todo vacío. Todas las líneas deben decir OK.

## Rutas
- `/` votar · `/admin` administrar · `/gala` revelar ganadores (pide la contraseña)

## Qué se guarda en Blob
- `estado.json` personas, categorías, nominados, votación abierta o cerrada
- `votos/<id>.json` una papeleta por persona; no se puede sobrescribir
- `fotos/` fotos achicadas · `historial/` copia antes de cada cambio del admin · `borrados/` votos borrados

Cada persona puede poner su foto desde su papeleta. Queda amarrada al teléfono que la subió (máx. 10 cambios); si el admin corrige una, queda fija. Se apaga con el interruptor del admin.

Para recuperar un voto borrado, copia su archivo de `borrados/` a `votos/<id>.json`.

## Editar
Cambia `src/index.html` o `lib/core.js`, corre `node build.mjs` y haz push.
Los sonidos se generan con `snd/make.py` (orquesta FluidR3 GM, licencia MIT).
