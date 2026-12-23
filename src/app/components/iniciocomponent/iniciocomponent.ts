import { Component, inject } from '@angular/core';
import { Resumencomponent } from './resumencomponent/resumencomponent';
import { Hoycomponent } from './hoycomponent/hoycomponent';
import { Menucomponent } from '../menucomponent/menucomponent';
import { Loginservice } from '../../services/loginservice';

// Inicio único: la administración ve el Panel; usuaria y delegada ven su día (Hoy)
@Component({
  selector: 'app-iniciocomponent',
  imports: [Menucomponent, Resumencomponent, Hoycomponent],
  templateUrl: './iniciocomponent.html',
  styleUrl: './iniciocomponent.css',
})
export class Iniciocomponent {
  readonly esAdmin = inject(Loginservice).hasAnyRole(['ADMIN']);
}
