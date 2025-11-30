import { Component, PLATFORM_ID, Inject, OnInit, OnDestroy } from '@angular/core';
import { isPlatformBrowser, CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ThemeService } from '../../services/theme.service'; // Import ThemeService
import { TranslationService } from '../../services/translation.service'; // Import TranslationService
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit, OnDestroy {

      public searchId: string = '';
      public errorMessage: string = '';
      public successMessage: string = '';
      public currentGuard: any = null; // Store the entire guard object
      public isLogoutModalVisible: boolean = false;
      public isDeleteModalVisible: boolean = false;
      public isLoading: boolean = false;
    
      private currentGuardId: string | null = null;
    
      // Theme property
      public currentTheme: 'light' | 'dark' = 'dark';

      // Language properties
      public uiText: any = {};
      private langSubscription!: Subscription;
      private themeSubscription!: Subscription;
    
      constructor(
        @Inject(PLATFORM_ID) private platformId: Object,
        private router: Router,
        private themeService: ThemeService,
        private translationService: TranslationService
      ) {}
    
      ngOnInit(): void {
        this.themeSubscription = this.themeService.currentTheme.subscribe(theme => {
          this.currentTheme = theme;
        });
        this.langSubscription = this.translationService.uiText.subscribe(translations => {
          this.uiText = translations.home || {};
        });
      }

      ngOnDestroy(): void {
        if (this.langSubscription) {
          this.langSubscription.unsubscribe();
        }
        if (this.themeSubscription) {
          this.themeSubscription.unsubscribe();
        }
      }
    
      // --- Theme Methods ---
      public setTheme(theme: 'light' | 'dark'): void {
        this.themeService.setTheme(theme);
      }
    
      // --- Navigation Methods ---
      public navigateTo(event: Event, path: string): void {
        event.preventDefault();
        this.router.navigate([path]);
      }

      public isActive(route: string): boolean {
        return this.router.url === route;
      }
    
      // --- Search and Data Methods ---
      public async onSearch(): Promise<void> {
        this.isLoading = true;
        this.currentGuard = null;
        this.errorMessage = '';
        this.successMessage = '';

        const searchId = this.searchId.trim();
    
        if (!searchId) {
          this.errorMessage = 'Por favor, ingrese un ID de guardia.';
          this.isLoading = false;
          return;
        }
    
        try {
          const response = await fetch(`http://localhost:3000/api/guards/${searchId}`);
    
          if (!response.ok) {
            if (response.status === 404) {
              this.errorMessage = `No se encontró ningún guardia con el ID ${searchId}.`;
            } else {
              const errorData = await response.json().catch(() => null); // Catch potential JSON parsing errors
              this.errorMessage = `Error del servidor: ${errorData?.message || response.statusText}`;
            }
            throw new Error(this.errorMessage);
          }
    
          const guard = await response.json();
          
          if (guard && guard.idEmpleado) {
            this.currentGuard = guard;
            this.currentGuardId = guard.idEmpleado; // Set the current guard ID
            this.successMessage = 'Guardia encontrado!';
          } else {
            this.errorMessage = 'El formato de la respuesta del guardia no es válido.';
          }
    
        } catch (error: any) {
          console.error('Error en la búsqueda:', error);
          if (!this.errorMessage) { // Avoid overwriting a more specific error message
            this.errorMessage = `Ocurrió un error al buscar al guardia.`;
          }
        } finally {
          this.isLoading = false;
        }
      }

      public clearSearch(): void {
        this.searchId = '';
        this.errorMessage = '';
        this.successMessage = '';
        this.resetGuardState();
        this.isLoading = false; // Also stop loading on clear
      }
    
      public getGuardImageUrl(): string {
          if (this.currentGuard && this.currentGuard.foto) {
              return `http://localhost:3000${this.currentGuard.foto}`;
          }
          return 'https://via.placeholder.com/150';
      }
    
      // --- Delete Methods ---
      public deleteGuard(): void {
        if (!this.currentGuardId) {
          // Although the button should be disabled, this is a safeguard
          this.errorMessage = 'Por favor, busque y seleccione un guardia primero.';
          setTimeout(() => this.errorMessage = '', 3000);
          return;
        }
        this.showDeleteModal();
      }
    
      public async confirmDelete(): Promise<void> {
        if (!this.currentGuardId) return;
        this.isLoading = true;
    
        try {
          const response = await fetch(`http://localhost:3000/api/guards/${this.currentGuardId}`, {
            method: 'DELETE',
          });
    
          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Error al eliminar el guardia.');
          }
    
          this.successMessage = 'Guardia eliminado correctamente.';
          this.clearSearch(); // Use clearSearch to reset the view
          setTimeout(() => this.successMessage = '', 3000);
    
        } catch (error: any) {
          console.error('Error al eliminar guardia:', error);
          this.errorMessage = error.message;
        } finally {
          this.isLoading = false;
          this.hideDeleteModal();
        }
      }  
  
    // --- Modal Methods ---
    public showLogoutModal(): void {
      this.isLogoutModalVisible = true;
    }
  
    public hideLogoutModal(): void {
      this.isLogoutModalVisible = false;
    }
    
    public confirmLogout(): void {
        this.router.navigate(['/']);
    }
  
    public showDeleteModal(): void {
      this.isDeleteModalVisible = true;
    }
  
    public hideDeleteModal(): void {
      this.isDeleteModalVisible = false;
    }
  
    // --- Private Helper ---
    private renderNotFound(): void {
      this.resetGuardState();
      this.errorMessage = 'No se encontró ningún guardia con ese ID.';
    }
  
    private resetGuardState(): void {
      this.currentGuard = null;
      this.currentGuardId = null;
    }
  }
  