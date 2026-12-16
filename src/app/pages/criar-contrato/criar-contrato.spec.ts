import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CriarContrato } from './criar-contrato';

describe('CriarContrato', () => {
  let component: CriarContrato;
  let fixture: ComponentFixture<CriarContrato>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CriarContrato],
    }).compileComponents();

    fixture = TestBed.createComponent(CriarContrato);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
