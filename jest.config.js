/** @type {import('jest').Config} */
export default {
  testEnvironment: "node",
  // Proyecto con módulos ES nativos: no hace falta transformar el código
  transform: {},
  testMatch: ["**/__tests__/**/*.test.js"],
};
