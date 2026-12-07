-- OPCIONAL. Ejecuta con tu usuario administrador de MySQL, después de cambiar la clave.
-- Ajusta el host y nombre de la base si tu instalación utiliza otros valores.
CREATE USER 'aluna_app'@'localhost' IDENTIFIED BY 'REEMPLAZA_POR_UNA_CLAVE_PROPIA';
GRANT SELECT, INSERT, UPDATE, DELETE ON aluna.* TO 'aluna_app'@'localhost';
