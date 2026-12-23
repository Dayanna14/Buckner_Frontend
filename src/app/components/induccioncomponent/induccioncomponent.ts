import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Menucomponent } from '../menucomponent/menucomponent';

@Component({
  selector: 'app-induccioncomponent',
  imports: [Menucomponent, RouterOutlet],
  templateUrl: './induccioncomponent.html',
  styleUrl: './induccioncomponent.css',
})
export class Induccioncomponent {}
