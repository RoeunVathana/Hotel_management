'use strict';

const fs = require('fs');
const path = require('path');
const Sequelize = require('sequelize');
const process = require('process');
const basename = path.basename(__filename);
const env = process.env.NODE_ENV || 'development';
const configPath = path.join(__dirname, '../config/config.json');
const cleanEnvValue = (value) => typeof value === 'string'
  ? value.trim().replace(/^['"]|['"]$/g, '').replace(/,$/, '')
  : value;
const databaseDialect = cleanEnvValue(process.env.DB_DIALECT) || 'postgres';
const configuredPort = Number(cleanEnvValue(process.env.DB_PORT));
const environmentConfig = {
  database: cleanEnvValue(process.env.DB_NAME) || 'hotel_management_db2',
  username: cleanEnvValue(process.env.DB_USER) || 'postgres',
  password: cleanEnvValue(process.env.DB_PASSWORD) || '',
  host: cleanEnvValue(process.env.DB_HOST) || '127.0.0.1',
  port: databaseDialect === 'postgres' && configuredPort === 3306 ? undefined : configuredPort || undefined,
  dialect: databaseDialect,
  logging: false,
};
const config = fs.existsSync(configPath)
  ? require(configPath)[env]
  : environmentConfig;
const db = {};

let sequelize;
if (config.use_env_variable) {
  sequelize = new Sequelize(process.env[config.use_env_variable], config);
} else {
  sequelize = new Sequelize(config.database, config.username, config.password, config);
}

fs
  .readdirSync(__dirname)
  .filter(file => {
    return (
      file.indexOf('.') !== 0 &&
      file !== basename &&
      file.slice(-3) === '.js' &&
      file.indexOf('.test.js') === -1
    );
  })
  .forEach(file => {
    const model = require(path.join(__dirname, file))(sequelize, Sequelize.DataTypes);
    db[model.name] = model;
  });

Object.keys(db).forEach(modelName => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
