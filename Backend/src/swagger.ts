import swaggerJSDoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'MenaTube API',
      version: '1.0.0',
      description: 'Node.js Express API Documentation for MenaTube',
    },
    servers: [
      {
        url: 'http://localhost:5001',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: [
    './src/controllers/*.ts',
    './src/routes/*.ts',
    './dist/controllers/*.js',
    './dist/routes/*.js',
  ],
};

const swaggerSpec = swaggerJSDoc(options);

export default swaggerSpec;