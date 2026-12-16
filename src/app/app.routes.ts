import { Routes } from '@angular/router';

import { Home } from './pages/home/home';
import { Login } from './pages/login/login';
import { Admin } from './pages/admin/admin';
import { CriarContrato } from './pages/criar-contrato/criar-contrato';
import { PreencherContrato } from './pages/preencher-contrato/preencher-contrato';
import { GerenciarContratos } from './pages/gerenciar-contratos/gerenciar-contratos';

import { authGuard } from './guards/auth-guard';

export const routes: Routes = [

  { path: '', component: Home },

  { path: 'login', component: Login },

  {
    path: 'painel-adm',
    component: Admin,
    canActivate: [authGuard]
  },

  {
    path: 'criar-contrato',
    component: CriarContrato,
    canActivate: [authGuard]
  },

  {
    path: 'preencher-contrato/:token',
    component: PreencherContrato
  },

  {
    path: 'gerenciar-contratos',
    component: GerenciarContratos,
    canActivate: [authGuard]
  }

];
