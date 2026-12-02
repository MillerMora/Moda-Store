import { useState } from 'react';

export function About() {
  return (
    <div className="prose">
      <p className="eyebrow">Nosotros</p>
      <h1>Una tienda hecha para vestir el día a día</h1>
      <p>Moda Store nació como un proyecto de tienda de ropa y accesorios. Organizamos nuestras prendas por colecciones, tallas y colores para que encontrar lo que buscas sea simple.</p>
      <p>Esta es una versión de demostración: los productos, precios y textos son de ejemplo y se gestionan desde el panel del personal.</p>
    </div>
  );
}

export function Contact() {
  const [sent, setSent] = useState(false);
  return (
    <div className="narrow">
      <p className="eyebrow">Contacto</p>
      <h1>Escríbenos</h1>
      {sent ? <div className="card">Gracias por tu mensaje. (Demostración: el formulario no envía datos todavía.)</div> : (
        <form className="card" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
          <div className="field"><label>Nombre</label><input required /></div>
          <div className="field"><label>Correo</label><input type="email" required /></div>
          <div className="field"><label>Mensaje</label><textarea rows="5" required /></div>
          <button className="btn">Enviar mensaje</button>
        </form>
      )}
    </div>
  );
}
