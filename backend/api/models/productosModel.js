import pool from "../config/baseDatos.js";

const buildProductsQuery = ({ category, text, lat, lng, distance }) => {
    const where = [];
    const whereParams = [];
    const selectParams = [];
    const havingParams = [];

    let join = "";
    let select = "p.*";
    let groupBy = "";
    let having = "";
    let orderBy = " ORDER BY p.fecha_creacion DESC";

    if (category !== undefined && category !== null) {
        where.push("p.id_categoria = ?");
        whereParams.push(category);
    }

    if (text) {
        where.push("(p.nombre LIKE ? OR p.descripcion LIKE ?)");
        const like = `%${text}%`;
        whereParams.push(like, like);
    }

    const hasGeo = Number.isFinite(lat) && Number.isFinite(lng) && Number.isFinite(distance);
    if (hasGeo) {
        join = " JOIN puntos_entrega pe ON pe.id_vendedor = p.id_vendedor";

        const distanceExpr =
            "(6371 * acos(" +
            "cos(radians(?)) * cos(radians(pe.lat)) * cos(radians(pe.lng) - radians(?)) +" +
            "sin(radians(?)) * sin(radians(pe.lat))" +
            "))";

        select = `p.*, MIN(${distanceExpr}) AS distance_km`;
        groupBy = " GROUP BY p.id";
        having = " HAVING distance_km <= ?";

        selectParams.push(lat, lng, lat);
        havingParams.push(distance);
        orderBy = " ORDER BY distance_km ASC, p.fecha_creacion DESC";
    }

    const whereClause = where.length ? ` WHERE ${where.join(" AND ")}` : "";

    const sql = `SELECT ${select} FROM productos p${join}${whereClause}${groupBy}${having}${orderBy}`;
    return { sql, params: [...selectParams, ...whereParams, ...havingParams] };
};

export const getProduct = async (filters = {}) => {
    const categoryRaw = filters.category ?? filters.id_categoria ?? null;
    const category =
        categoryRaw === undefined || categoryRaw === null || categoryRaw === ""
            ? null
            : Number.parseInt(String(categoryRaw), 10);

    const text = filters.text ? String(filters.text) : "";

    const lat = filters.lat === undefined ? NaN : Number.parseFloat(String(filters.lat));
    const lng = filters.lng === undefined ? NaN : Number.parseFloat(String(filters.lng));
    const distance =
        filters.distance === undefined ? NaN : Number.parseFloat(String(filters.distance));

    const { sql, params } = buildProductsQuery({
        category: Number.isFinite(category) ? category : null,
        text,
        lat,
        lng,
        distance,
    });

    const [result] = await pool.query(sql, params);
    return result;
};

export const getProductById = async (id) => {
    const [rows] = await pool.query("SELECT * FROM productos WHERE id = ?", [id]);
    return rows[0] || null;
};

export const getProductByVendedor = async(id_vendedor) =>{
    const [result] = await pool.query(
        "select * from productos where id_vendedor = ? order by fecha_creacion desc",
        [id_vendedor]
    )

    return result;
}

export const getProductByCategoria = async(id_categoria) =>{
    const [result] = await pool.query(
        "select * from productos where id_categoria = ? order by fecha_creacion desc",
        [id_categoria]
    );

    return result;
}

export const postProduct = async (nombre, id_categoria, tipo, stock, precio, descripcion, imagen, id_vendedor) => {
    
    const [result] = await pool.query(
       ` INSERT INTO productos (nombre, id_categoria, tipo, stock, precio, 
        descripcion, imagen, id_vendedor) VALUES (?, ?, ?, ?, ?, ?, ?, ?) `, 
        [nombre, id_categoria, tipo, stock, precio, descripcion, imagen, id_vendedor]
    );

    return result;
};

export const putProduct = async (nombre, id_categoria, tipo, stock, precio, descripcion, imagen, id, id_vendedor) => {
    const [result] = await pool.query(
        `UPDATE productos SET nombre = ?, id_categoria = ?, tipo = ?, stock = ?, precio = ?, descripcion = ?, 
        imagen = ?
        WHERE id = ? and id_vendedor = ?`,
        [nombre, id_categoria, tipo, stock, precio, descripcion, imagen, id, id_vendedor]
    );

    return result;
}

export const deleteProductById = async(id) => {
    const [result] = await pool.query(`DELETE FROM productos WHERE id = ?`, [id]);
    return result;
}

export const deleteProductByIdForVendedor = async (id, id_vendedor) => {
    const [result] = await pool.query(
        `DELETE FROM productos WHERE id = ? AND id_vendedor = ?`,
        [id, id_vendedor]
    );
    return result;
};
