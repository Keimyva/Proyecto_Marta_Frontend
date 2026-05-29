let carrito = JSON.parse(localStorage.getItem('martis_carrito') || '[]');

function guardarCarrito() {
  localStorage.setItem('martis_carrito', JSON.stringify(carrito));
  actualizarBadge();
}

function actualizarBadge() {
  const badge = document.getElementById('badge-carrito');
  if (badge) {
    const total = carrito.reduce((s, i) => s + i.cantidad, 0);
    badge.textContent = total;
  }
}

function abrirCarrito() {
  document.getElementById('panel-carrito')?.classList.add('abierto');
  document.getElementById('overlay')?.classList.add('visible');
  renderizarPanelCarrito();
}

function cerrarCarrito() {
  document.getElementById('panel-carrito')?.classList.remove('abierto');
  document.getElementById('overlay')?.classList.remove('visible');
}

function renderizarPanelCarrito() {
  const cont    = document.getElementById('carrito-items');
  const totalEl = document.getElementById('carrito-total');
  if (!cont) return;

  if (carrito.length === 0) {
    cont.innerHTML = '<p class="carrito-vacio">Tu carrito esta vacio.</p>';
    if (totalEl) totalEl.textContent = '₡0';
    return;
  }

  let html = '', total = 0;
  carrito.forEach((item, idx) => {
    total += item.precio * item.cantidad;
    html += `
      <div class="item-carrito">
        <img src="${item.imagen_url || ''}" alt="${item.nombre}" onerror="this.style.background='#f5e6e8';this.src=''" />
        <div class="item-info">
          <div class="item-nombre">${item.nombre}</div>
          <div class="item-precio">₡${item.precio.toLocaleString('es-CR')}</div>
          <div class="item-qty">
            <button class="btn-qty" onclick="cambiarCantidad(${idx}, -1)">-</button>
            <span class="qty-num">${item.cantidad}</span>
            <button class="btn-qty" onclick="cambiarCantidad(${idx}, 1)">+</button>
          </div>
        </div>
        <button class="btn-eliminar-item" onclick="eliminarDelCarrito(${idx})">x</button>
      </div>`;
  });

  cont.innerHTML = html;
  if (totalEl) totalEl.textContent = '₡' + total.toLocaleString('es-CR');
}

function agregarAlCarrito(producto) {
  const idx = carrito.findIndex(i => i.id === producto.id);
  if (idx >= 0) {
    carrito[idx].cantidad += 1;
  } else {
    carrito.push({ ...producto, cantidad: 1 });
  }
  guardarCarrito();
  renderizarPanelCarrito();
  abrirCarrito();
}

function cambiarCantidad(idx, delta) {
  carrito[idx].cantidad += delta;
  if (carrito[idx].cantidad <= 0) carrito.splice(idx, 1);
  guardarCarrito();
  renderizarPanelCarrito();
}

function eliminarDelCarrito(idx) {
  carrito.splice(idx, 1);
  guardarCarrito();
  renderizarPanelCarrito();
}

async function cargarProductos(categoria) {
  const grid = document.getElementById('grid-productos');
  if (!grid) return;
  grid.innerHTML = '<p class="cargando">Cargando productos...</p>';

  try {
    const productos = await API.getProductos(categoria);
    if (productos.length === 0) {
      grid.innerHTML = '<p class="cargando">No hay productos en esta categoria.</p>';
      return;
    }
    grid.innerHTML = productos.map(p => `
      <div class="tarjeta">
        <img class="tarjeta-img"
             src="${p.imagen_url || ''}"
             alt="${p.nombre}"
             onerror="this.style.background='#f5e6e8';this.removeAttribute('src')" />
        <div class="tarjeta-body">
          <div class="tarjeta-cat">${p.categoria}</div>
          <div class="tarjeta-nombre">${p.nombre}</div>
          <div class="tarjeta-talla">Talla: ${p.talla} &nbsp;|&nbsp; Stock: ${p.stock}</div>
          <div class="tarjeta-footer">
            <span class="tarjeta-precio">₡${p.precio.toLocaleString('es-CR')}</span>
            ${p.stock > 0
              ? `<button class="btn-agregar" onclick='agregarAlCarrito(${JSON.stringify(p)})'>Agregar</button>`
              : `<span class="sin-stock">Sin stock</span>`
            }
          </div>
        </div>
      </div>`).join('');
  } catch (e) {
    grid.innerHTML = `<p class="cargando" style="color:#a33">No se pudo conectar con el servidor.</p>`;
  }
}

function renderizarCarritoCompleto() {
  const cont    = document.getElementById('resumen-items');
  const totalEl = document.getElementById('total-checkout');
  if (!cont) return;

  if (carrito.length === 0) {
    cont.innerHTML = '<p class="cargando">Tu carrito esta vacio. <a href="index.html">Volver a la tienda</a></p>';
    return;
  }

  let total = 0;
  cont.innerHTML = carrito.map(item => {
    const sub = item.precio * item.cantidad;
    total += sub;
    return `
      <div class="item-resumen">
        <img src="${item.imagen_url || ''}" alt="${item.nombre}" onerror="this.style.background='#f5e6e8';this.src=''" />
        <div class="item-resumen-info">
          <h3>${item.nombre}</h3>
          <p>Talla: ${item.talla} &nbsp;|&nbsp; Cantidad: ${item.cantidad}</p>
          <p>₡${sub.toLocaleString('es-CR')}</p>
        </div>
      </div>`;
  }).join('');

  if (totalEl) totalEl.textContent = '₡' + total.toLocaleString('es-CR');
}

async function confirmarPedido() {
  const nombre = document.getElementById('nombre')?.value.trim();
  const email  = document.getElementById('email')?.value.trim();
  const msg    = document.getElementById('msg-pedido');

  if (!nombre || !email) {
    if (msg) msg.textContent = 'Por favor completa tu nombre y correo.';
    return;
  }
  if (carrito.length === 0) {
    if (msg) msg.textContent = 'El carrito esta vacio.';
    return;
  }

  const btn = document.getElementById('btn-confirmar');
  if (btn) btn.disabled = true;

  try {
    const pedido = await API.crearPedido({
      cliente_nombre: nombre,
      cliente_email:  email,
      items: carrito.map(i => ({ producto_id: i.id, cantidad: i.cantidad })),
    });
    carrito = [];
    guardarCarrito();
    if (msg) {
      msg.style.color = '#3a7a4a';
      msg.textContent = `Pedido #${pedido.id} confirmado. Gracias, ${nombre}.`;
    }
    document.getElementById('resumen-items').innerHTML = '';
    document.getElementById('total-checkout').textContent = '0';
  } catch (e) {
    if (msg) msg.textContent = `Error: ${e.message}`;
    if (btn) btn.disabled = false;
  }
}

async function cargarTablaProductos() {
  const tbody = document.getElementById('tbody-productos');
  if (!tbody) return;

  try {
    const productos = await API.getProductos();
    tbody.innerHTML = productos.map(p => `
      <tr>
        <td>${p.id}</td>
        <td>${p.nombre}</td>
        <td>${p.categoria}</td>
        <td>₡${p.precio.toLocaleString('es-CR')}</td>
        <td>${p.stock}</td>
        <td>
          <button class="btn-editar" onclick="editarProducto(${JSON.stringify(p).replace(/"/g, '&quot;')})">Editar</button>
          <button class="btn-eliminar" onclick="borrarProducto(${p.id})">Eliminar</button>
        </td>
      </tr>`).join('');
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="6" style="color:#a33">No se pudo conectar con el servidor.</td></tr>`;
  }
}

function abrirFormulario(prod = null) {
  document.getElementById('form-card').style.display = 'block';
  document.getElementById('form-titulo').textContent  = prod ? 'Editar producto' : 'Nuevo producto';
  document.getElementById('prod-id').value            = prod?.id          || '';
  document.getElementById('prod-nombre').value        = prod?.nombre      || '';
  document.getElementById('prod-precio').value        = prod?.precio      || '';
  document.getElementById('prod-categoria').value     = prod?.categoria   || 'Camisas';
  document.getElementById('prod-talla').value         = prod?.talla       || '';
  document.getElementById('prod-stock').value         = prod?.stock       || '';
  document.getElementById('prod-imagen').value        = prod?.imagen_url  || '';
  document.getElementById('prod-descripcion').value   = prod?.descripcion || '';
  document.getElementById('msg-admin').textContent    = '';
}

function editarProducto(prod) { abrirFormulario(prod); }
function cerrarFormulario()   { document.getElementById('form-card').style.display = 'none'; }

async function guardarProducto() {
  const id  = document.getElementById('prod-id').value;
  const msg = document.getElementById('msg-admin');
  const data = {
    nombre:      document.getElementById('prod-nombre').value,
    precio:      parseFloat(document.getElementById('prod-precio').value),
    categoria:   document.getElementById('prod-categoria').value,
    talla:       document.getElementById('prod-talla').value,
    stock:       parseInt(document.getElementById('prod-stock').value, 10),
    imagen_url:  document.getElementById('prod-imagen').value,
    descripcion: document.getElementById('prod-descripcion').value,
  };

  try {
    if (id) {
      await API.actualizarProducto(id, data);
      msg.style.color = '#3a7a4a';
      msg.textContent = 'Producto actualizado correctamente.';
    } else {
      await API.crearProducto(data);
      msg.style.color = '#3a7a4a';
      msg.textContent = 'Producto creado correctamente.';
    }
    await cargarTablaProductos();
    setTimeout(cerrarFormulario, 1200);
  } catch (e) {
    msg.style.color = '#a33';
    msg.textContent = `Error: ${e.message}`;
  }
}

async function borrarProducto(id) {
  if (!confirm('Confirmar eliminacion del producto.')) return;
  try {
    await API.eliminarProducto(id);
    cargarTablaProductos();
  } catch (e) {
    alert(`Error: ${e.message}`);
  }
}

async function cargarTablaPedidos() {
  const tbody = document.getElementById('tbody-pedidos');
  if (!tbody) return;

  try {
    const pedidos = await API.getPedidos();
    if (pedidos.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="cargando">Sin pedidos registrados.</td></tr>';
      return;
    }
    tbody.innerHTML = pedidos.map(p => `
      <tr>
        <td>#${p.id}</td>
        <td>${p.cliente_nombre}<br><small style="color:#9e8e8e">${p.cliente_email}</small></td>
        <td>₡${p.total.toLocaleString('es-CR')}</td>
        <td>${p.fecha}</td>
        <td><span class="badge-estado badge-${p.estado}">${p.estado}</span></td>
        <td>
          <select onchange="cambiarEstado(${p.id}, this.value)">
            <option value="pendiente"  ${p.estado==='pendiente' ?'selected':''}>Pendiente</option>
            <option value="confirmado" ${p.estado==='confirmado'?'selected':''}>Confirmado</option>
            <option value="enviado"    ${p.estado==='enviado'   ?'selected':''}>Enviado</option>
          </select>
        </td>
      </tr>`).join('');
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="6" style="color:#a33">No se pudo conectar con el servidor.</td></tr>`;
  }
}

async function cambiarEstado(id, estado) {
  try {
    await API.actualizarEstado(id, estado);
    cargarTablaPedidos();
  } catch (e) {
    alert(`Error: ${e.message}`);
  }
}

actualizarBadge();
