import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Menucomponent } from '../menucomponent/menucomponent';

// Gastos y reportes (administración): menú + la pantalla hija
@Component({
  selector: 'app-gastocomponent',
  imports: [Menucomponent, RouterOutlet],
  templateUrl: './gastocomponent.html',
  styleUrl: './gastocomponent.css',
})
export class Gastocomponent {}
