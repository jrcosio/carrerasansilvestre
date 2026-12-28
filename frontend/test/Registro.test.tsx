import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it } from 'vitest';
import { almacen, elegirEdicion, useVista } from '../src/datos/gestion.ts';
import { Avisos } from '../src/diseno/avisos.tsx';
import { Registro } from '../src/gestion/Registro.tsx';
import { EDICION, estadoServidor } from './ayuda.ts';

function Pantalla() {
  const vista = useVista(EDICION);
  return (
    <>
      {vista && <Registro vista={vista} />}
      <Avisos />
    </>
  );
}

const dorsal = () => screen.getByLabelText('Dorsal') as HTMLInputElement;
const nombre = () => screen.getByLabelText('Nombre completo') as HTMLInputElement;
const total = () => screen.getByTestId('total').textContent;

beforeEach(async () => {
  await almacen.vaciar();
  await almacen.guardarEstado(estadoServidor({ participantes: [] }));
  await elegirEdicion(EDICION);
  render(<Pantalla />);
  await screen.findByLabelText('Dorsal');
});

it('inscribe solo con el teclado y queda listo para el siguiente', async () => {
  const usuario = userEvent.setup();
  dorsal().focus();
  await usuario.keyboard('12{Tab}Íñigo Peña{Tab}m{Enter}');
  await waitFor(() => expect(total()).toBe('1'));
  expect(dorsal().value).toBe('');
  expect(nombre().value).toBe('');
  expect(document.activeElement).toBe(dorsal());
  expect(await screen.findByText('Añadido: Íñigo Peña (dorsal 012)')).toBeTruthy();

  await usuario.keyboard('0{Tab}Begoña{Tab}f{Enter}');
  await waitFor(() => expect(total()).toBe('2'));
  expect(screen.getByTestId('total-m').textContent).toBe('1');
  expect(screen.getByTestId('total-f').textContent).toBe('1');
});

it('dice qué falta y lleva el cursor a ese campo', async () => {
  const usuario = userEvent.setup();
  const anadir = screen.getByRole('button', { name: 'Añadir' });
  await usuario.click(anadir);
  expect(await screen.findByText('Introduce un dorsal')).toBeTruthy();
  expect(document.activeElement).toBe(dorsal());

  await usuario.type(dorsal(), '-4');
  await usuario.click(anadir);
  expect(await screen.findByText('Dorsal inválido')).toBeTruthy();

  await usuario.clear(dorsal());
  await usuario.type(dorsal(), '4');
  await usuario.click(anadir);
  expect(await screen.findByText('Introduce el nombre')).toBeTruthy();
  expect(document.activeElement).toBe(nombre());

  await usuario.type(nombre(), 'Ana');
  await usuario.click(anadir);
  expect(await screen.findByText('Selecciona la categoría')).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByLabelText('Masculino'));
  expect(total()).toBe('0');
});

it('avisa del dorsal repetido y conserva lo escrito', async () => {
  const usuario = userEvent.setup();
  dorsal().focus();
  await usuario.keyboard('7{Tab}Ana{Tab}f{Enter}');
  await waitFor(() => expect(total()).toBe('1'));
  await usuario.keyboard('7{Tab}Eva{Tab}f{Enter}');
  expect(await screen.findByText('El dorsal 007 ya existe')).toBeTruthy();
  expect(nombre().value).toBe('Eva');
  expect(document.activeElement).toBe(dorsal());
  expect(total()).toBe('1');
});
