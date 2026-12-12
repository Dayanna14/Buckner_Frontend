import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Menucomponent } from '../menucomponent/menucomponent';

@Component({
  selector: 'app-listacompracomponent',
  imports: [Menucomponent, RouterOutlet],
  templateUrl: './listacompracomponent.html',
  styleUrl: './listacompracomponent.css',
})
export class Listacompracomponent {}
