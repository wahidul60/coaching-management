import { Router } from 'express';
import courseController from '../controllers/course.controller.js';

const router = Router();

router.get('/', courseController.getCourses);
router.post('/', courseController.createCourse);
router.put('/:id', courseController.updateCourse);
router.patch('/:id', courseController.updateCourse);
router.delete('/:id', courseController.deleteCourse);



export default router;


