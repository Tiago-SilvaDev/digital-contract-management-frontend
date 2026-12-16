import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PreencherContrato } from './preencher-contrato';

describe('PreencherContrato', () => {
  let component: PreencherContrato;
  let fixture: ComponentFixture<PreencherContrato>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PreencherContrato],
    }).compileComponents();

    fixture = TestBed.createComponent(PreencherContrato);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
