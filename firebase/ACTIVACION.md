# Acceso al portal del área de CT

Proyecto Firebase: `fisica-2027---saco-oliveros`. El proyecto ya tiene ingreso con Google, el dominio autorizado `coordfis.github.io` y Firestore. La cuenta de administración del proyecto es `coord.fis@sacooliveros.edu.pe`. El rol de coordinación de área dentro de la página corresponde a `alexludenah@gmail.com`.

| Rol | Cuenta | Acceso desde la página |
| --- | --- | --- |
| Área | alexludenah@gmail.com | Consulta y publica en los tres cursos |
| Física | coord.fis@sacooliveros.edu.pe | Consulta Física y sus programas anteriores |
| Química | Pendiente | Sin acceso hasta registrar el correo |
| Biología | Pendiente | Sin acceso hasta registrar el correo |

## Activar el catálogo

Publicar [firestore.rules](firestore.rules) en Firestore Database → Reglas del proyecto institucional. Con Firebase CLI autenticada también se puede ejecutar desde la raíz:

```sh
firebase deploy --only firestore:rules --project fisica-2027---saco-oliveros
```

GitHub Pages y las reglas de Firebase se publican por separado. Cada enlace nuevo crea un documento en `cursosCT/{curso}/materiales/{id}`. La colección se crea con el primer enlace. La página lee desde el servidor y actualiza el listado al recibir cambios. Los materiales de Física anteriores se siguen leyendo de `portales/fisica2027`, en su estructura original.

Cuando se conozcan los correos de Química y Biología, añadir cada correo con su curso en `access-policy.js` y en la función `canReadCourse` de las reglas. Publicar las reglas y el sitio. No habilitar dominios completos. Los permisos de los archivos de Drive se administran en Drive.

## Comprobación con las cuentas reales

Ingresar como coordinador de área y publicar un enlace de prueba en el curso, grado y tipo elegidos. Abrir el portal en otra sesión con la cuenta de Física y comprobar que aparecen únicamente los enlaces de Física y su archivo por programas. Una cuenta distinta debe quedar fuera. La cuenta de Física debe recibir una denegación si intenta escribir o leer los cursos de Química o Biología mediante el cliente de Firestore.
