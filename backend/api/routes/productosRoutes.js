import express from "express";
import { requireAuth } from "../middlewares/requiereAuth.js";
import {
  fetchProducts,
  fetchProductById,
  updateProduct,
  insertProduct,
  deleteProduct,
  fetchProductsByVendedor,
  fetchProductsByCategoria,
} from "../controllers/productosController.js";

import { upload } from "../middlewares/configMulter.js";

const router = express.Router();

router.get('/', fetchProducts);

router.get('/me', requireAuth, fetchProductsByVendedor);

router.get('/categoria/:id_categoria', fetchProductsByCategoria);

router.get('/:id', fetchProductById);

router.post('/', requireAuth, upload.single('imagen'), insertProduct);

router.put('/:id', requireAuth, upload.single('imagen'), updateProduct);

router.delete('/:id', requireAuth, deleteProduct);

export default router;
