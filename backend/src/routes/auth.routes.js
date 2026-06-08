import { Router } from 'express';
import { login, registrarUsuario, logout, perfil } from '../controllers/auth.controller.js';
import { verificarToken, requiereRol } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/login',    login);
router.post('/logout',   verificarToken, logout);
router.get('/perfil',    verificarToken, perfil);
router.post('/usuarios', verificarToken, requiereRol('ADMIN'), registrarUsuario);

export default router;
