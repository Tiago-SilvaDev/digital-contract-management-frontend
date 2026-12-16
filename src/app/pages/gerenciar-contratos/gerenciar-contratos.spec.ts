import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GerenciarContratos } from './gerenciar-contratos';

describe('GerenciarContratos', () => {
  let component: GerenciarContratos;
  let fixture: ComponentFixture<GerenciarContratos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GerenciarContratos],
    }).compileComponents();

    fixture = TestBed.createComponent(GerenciarContratos);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
