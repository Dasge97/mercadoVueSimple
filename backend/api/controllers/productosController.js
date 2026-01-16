import {
  getProduct,
  getProductById,
  postProduct,
  putProduct,
  deleteProductByIdForVendedor,
  getProductByVendedor,
  getProductByCategoria,
} from '../models/productosModel.js';

export async function fetchProducts(req, res, next) {
  try {
    const { category, text, location, distance, lat, lng } = req.query ?? {};

    let parsedLat = lat;
    let parsedLng = lng;

    if ((parsedLat === undefined || parsedLng === undefined) && location) {
      const [locLat, locLng] = String(location).split(',').map((p) => p.trim());
      parsedLat = locLat;
      parsedLng = locLng;
    }

    const result = await getProduct({
      category,
      text,
      lat: parsedLat,
      lng: parsedLng,
      distance,
    });

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function fetchProductById(req, res, next) {
  try {
    const productId = Number.parseInt(String(req.params.id), 10);
    if (!Number.isFinite(productId)) {
      return res.status(400).json({ message: 'ID de producto invalido.' });
    }

    const product = await getProductById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Producto no encontrado' });
    }

    return res.status(200).json(product);
  } catch (error) {
    return next(error);
  }
}

export async function fetchProductsByVendedor(req, res, next) {
  try {
    const vendedorIdRaw = req.user?.id;
    const id_vendedor = Number.parseInt(String(vendedorIdRaw), 10);

    if (!Number.isFinite(id_vendedor)) {
      const error = new Error('No autenticado.');
      error.status = 401;
      return next(error);
    }

    const result = await getProductByVendedor(id_vendedor);
    return res.status(200).json(Array.isArray(result) ? result : []);
  } catch (error) {
    return next(error);
  }
}

export async function fetchProductsByCategoria(req, res, next) {
  try {
    const categoriaIdRaw = req.params.id_categoria;
    const id_categoria = Number.parseInt(String(categoriaIdRaw), 10);

    if (!Number.isFinite(id_categoria)) {
      const error = new Error('No existe.');
      error.status = 401;
      return next(error);
    }

    const result = await getProductByCategoria(id_categoria);
    return res.status(200).json(Array.isArray(result) ? result : []);
  } catch (error) {
    return next(error);
  }
}

export async function updateProduct(req, res, next) {
  try {
    if (!req.user?.id) {
      const error = new Error('No autenticado.');
      error.status = 401;
      return next(error);
    }
    const vendedorId = req.user.id;

    const productoId = Number.parseInt(String(req.params.id), 10);
    if (!Number.isFinite(productoId)) {
      return res.status(400).json({ message: 'Error: ID de producto invalido.' });
    }

    let { nombre, tipo, stock, precio, descripcion, imagen_anterior } = req.body;
    const id_categoria_raw = req.body?.id_categoria ?? req.body?.categoria;

    const nombreImagen =
      req.file?.filename ??
      (req.body?.imagen ? String(req.body.imagen) : null) ??
      (imagen_anterior ? String(imagen_anterior) : null);

    const id_categoria =
      id_categoria_raw === undefined || id_categoria_raw === null || id_categoria_raw === ''
        ? null
        : Number.parseInt(String(id_categoria_raw), 10);

    if (id_categoria !== null && !Number.isFinite(id_categoria)) {
      return res.status(400).json({ message: 'id_categoria invalido' });
    }

    stock = Number.parseFloat(String(stock));
    precio = Number.parseFloat(String(precio));

    if (!nombre || !tipo || !descripcion) {
      return res.status(400).json({ message: 'Faltan campos obligatorios' });
    }

    if (!Number.isFinite(precio) || precio < 0) {
      return res.status(400).json({ message: 'El precio debe ser mayor o igual a 0' });
    }

    if (!Number.isFinite(stock) || stock < 0) {
      return res.status(400).json({ message: 'El stock no puede ser negativo' });
    }

    const result = await putProduct(
      nombre,
      id_categoria,
      tipo,
      stock,
      precio,
      descripcion,
      nombreImagen,
      productoId,
      vendedorId
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Producto no encontrado o no autorizado' });
    }

    return res.status(200).json({ message: 'Producto actualizado correctamente' });
  } catch (error) {
    return next(error);
  }
}

export async function insertProduct(req, res, next) {
  try {
    const nombreImagen = req.file?.filename ?? (req.body?.imagen ? String(req.body.imagen) : null);

    const { nombre, tipo, stock, precio, descripcion } = req.body;
    const categoriaRaw = req.body?.id_categoria ?? req.body?.categoria;

    const id_categoria =
      categoriaRaw === undefined || categoriaRaw === null || categoriaRaw === ''
        ? null
        : Number.parseInt(String(categoriaRaw), 10);

    const stockNum = Number.parseFloat(String(stock));
    const precioNum = Number.parseFloat(String(precio));

    const id_vendedor = req.user?.id;
    if (!id_vendedor) {
      const error = new Error('Inicia sesion');
      error.status = 401;
      throw error;
    }

    if (!nombre || !tipo || !descripcion) {
      return res.status(400).json({ message: 'Faltan campos obligatorios' });
    }

    if (id_categoria !== null && !Number.isFinite(id_categoria)) {
      return res.status(400).json({ message: 'id_categoria invalido' });
    }

    if (!Number.isFinite(precioNum) || precioNum < 0) {
      return res.status(400).json({ message: 'El precio debe ser un numero positivo' });
    }

    if (!Number.isFinite(stockNum) || stockNum < 0) {
      return res.status(400).json({ message: 'El stock debe ser un numero positivo' });
    }

    const result = await postProduct(
      nombre,
      id_categoria,
      tipo,
      stockNum,
      precioNum,
      descripcion,
      nombreImagen,
      id_vendedor
    );

    return res.status(201).json({
      message: 'Producto creado correctamente',
      id: result.insertId,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteProduct(req, res, next) {
  try {
    if (!req.user?.id) {
      const error = new Error('No autenticado.');
      error.status = 401;
      return next(error);
    }

    const productoId = Number.parseInt(String(req.params.id), 10);
    if (!Number.isFinite(productoId)) {
      return res.status(400).json({ message: 'Error: ID de producto invalido.' });
    }

    const result = await deleteProductByIdForVendedor(productoId, req.user.id);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Producto no encontrado o no autorizado' });
    }

    return res.status(200).json({ message: 'Producto eliminado correctamente' });
  } catch (error) {
    return next(error);
  }
}
