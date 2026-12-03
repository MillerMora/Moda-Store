CREATE DATABASE IF NOT EXISTS pintapp;
USE pintapp;

CREATE TABLE imagen (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tipo VARCHAR(50) NOT NULL,
    img MEDIUMBLOB NOT NULL
);

CREATE TABLE categoria (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre_categoria VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE colecciones (
    id INT AUTO_INCREMENT PRIMARY KEY,
    des VARCHAR(50) NOT NULL
);

CREATE TABLE usuario (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE,
    num_doc BIGINT NOT NULL UNIQUE,
    cell BIGINT NOT NULL,
    password_hash VARCHAR(255) NOT NULL, 
    rol ENUM('programador', 'vendedor', 'administrador', 'comprador') NOT NULL,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    estado BOOLEAN DEFAULT TRUE
);

CREATE TABLE prenda (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vendedor_id INT NOT NULL,
    coleccion_id INT NOT NULL,
    imagen_id INT NOT NULL,
    title VARCHAR(100) NOT NULL,
    size VARCHAR(10) NOT NULL,
    des VARCHAR(150) NOT NULL,
    color VARCHAR(50) NOT NULL,
    precio INT NOT NULL CHECK (precio >= 0),
    estado BOOLEAN DEFAULT TRUE,

    CONSTRAINT fk_coleccion
        FOREIGN KEY (coleccion_id) REFERENCES colecciones(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_imagen_prenda
        FOREIGN KEY (imagen_id) REFERENCES imagen(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_vendedor_prenda
        FOREIGN KEY (vendedor_id) REFERENCES usuario(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
);

CREATE TABLE categoria_prenda (
    prenda_id INT NOT NULL,
    categoria_id INT NOT NULL,

    PRIMARY KEY (prenda_id, categoria_id),

    CONSTRAINT fk_categoria_prenda
        FOREIGN KEY (prenda_id) REFERENCES prenda(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_categoria_categoria_prenda
        FOREIGN KEY (categoria_id) REFERENCES categoria(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

CREATE TABLE tokens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vendedor_id INT NOT NULL,
    token CHAR(64) NOT NULL UNIQUE,
    fecha_expiracion DATETIME NOT NULL,

    CONSTRAINT fk_vendedor_token
        FOREIGN KEY (vendedor_id) REFERENCES usuario(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

CREATE TABLE carrito (
    id INT AUTO_INCREMENT PRIMARY KEY,
    comprador_id INT,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_comprador_carrito
        FOREIGN KEY (comprador_id) REFERENCES usuario(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
);

CREATE TABLE carrito_detalle (
    id INT AUTO_INCREMENT PRIMARY KEY,
    carrito_id INT NOT NULL,
    prenda_id INT NOT NULL,
    cantidad INT NOT NULL DEFAULT 1 CHECK (cantidad > 0),
    precio_unitario INT NOT NULL CHECK (precio_unitario >= 0),

    CONSTRAINT fk_detalle_carrito
        FOREIGN KEY (carrito_id) REFERENCES carrito(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_detalle_prenda
        FOREIGN KEY (prenda_id) REFERENCES prenda(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    UNIQUE (carrito_id, prenda_id)
);

CREATE TABLE facturacion (
    id INT AUTO_INCREMENT PRIMARY KEY,
    comprador_id INT,
    guest_name VARCHAR(150),
    fecha DATETIME DEFAULT CURRENT_TIMESTAMP,
    carrito_total INT NOT NULL CHECK (carrito_total >= 0),

    CONSTRAINT fk_factura_comprador
        FOREIGN KEY (comprador_id) REFERENCES usuario(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
);

CREATE TABLE factura_detalle (
    id INT AUTO_INCREMENT PRIMARY KEY,
    factura_id INT NOT NULL,
    prenda_id INT NOT NULL,
    cantidad INT NOT NULL CHECK (cantidad > 0),
    precio_unitario INT NOT NULL CHECK (precio_unitario >= 0),

    CONSTRAINT fk_detalle_factura
        FOREIGN KEY (factura_id) REFERENCES facturacion(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_detalle_prenda_factura
        FOREIGN KEY (prenda_id) REFERENCES prenda(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
);

-- ==========================================
-- 1. CATEGORIAS (20 REGISTROS)
-- ==========================================

INSERT INTO categoria (nombre_categoria) VALUES
('Camisetas'),
('Pantalones'),
('Sudaderas'),
('Chaquetas'),
('Camisas'),
('Shorts'),
('Faldas'),
('Vestidos'),
('Abrigos'),
('Jeans'),
('Ropa deportiva'),
('Ropa formal'),
('Ropa casual'),
('Accesorios'),
('Calzado'),
('Gorras'),
('Buzos'),
('Blusas'),
('Leggings'),
('Ropa vintage');


-- ==========================================
-- 2. COLECCIONES (20 REGISTROS)
-- ==========================================

INSERT INTO colecciones (des) VALUES
('Primavera 2026'),
('Verano 2026'),
('Otono 2026'),
('Invierno 2026'),
('Coleccion urbana'),
('Coleccion vintage'),
('Coleccion deportiva'),
('Coleccion casual'),
('Coleccion elegante'),
('Coleccion clasica'),
('Streetwear'),
('Minimalista'),
('Retro'),
('Denim'),
('Oversize'),
('Coleccion juvenil'),
('Coleccion formal'),
('Edicion limitada'),
('Coleccion sostenible'),
('Basicos');

