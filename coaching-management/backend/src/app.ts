import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from './modules/auth/routes/auth.routes.js';
import studentRoutes from './modules/students/routes/student.routes.js';
import courseRoutes from './modules/courses/routes/course.routes.js';
import batchRoutes from './modules/batches/routes/batch.routes.js';
import paymentRoutes from './modules/payments/routes/payment.routes.js';
import approvalRoutes from './modules/approvals/routes/approval.routes.js';
import enrollmentRoutes from './modules/enrollments/routes/enrollment.routes.js';
import dashboardRoutes from './modules/dashboard/routes/dashboard.routes.js';
import errorHandler from './middleware/error.middleware.js';
import { loginRateLimiter } from './middleware/rateLimit.middleware.js';

const app = express();

// Trust proxy correctly for accurate IP detection behind reverse proxies
app.set('trust proxy', true);

app.use(helmet());

const allowedOrigins = [
  'http://localhost:3000',
  'https://coaching-management-liart.vercel.app',
  process.env.CORS_ORIGIN,
].filter((origin): origin is string => Boolean(origin));

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Not allowed by CORS: ${origin}`));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json());

// Health check endpoint
app.get('/health', (req: express.Request, res: express.Response) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', loginRateLimiter, authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/batches', batchRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/approvals', approvalRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Centralized Error Handler
app.use(errorHandler);

export default app;
