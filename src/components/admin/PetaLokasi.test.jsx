// Peta tidak boleh mengulang zoom/geser tiap kali induknya render ulang atau hitungan bertambah.
import React from 'react';
import { render, screen } from '@testing-library/react';
import L from 'leaflet';
import PetaLokasi from './PetaLokasi';

jest.mock('leaflet', () => ({ __esModule: true, default: { map: jest.fn(), tileLayer: jest.fn(), layerGroup: jest.fn(), circleMarker: jest.fn() } }));
jest.mock('leaflet/dist/leaflet.css', () => ({}), { virtual: true });

let peta;
beforeEach(() => {
  peta = { setView: jest.fn(), fitBounds: jest.fn(), remove: jest.fn() };
  peta.setView.mockReturnValue(peta);
  L.map.mockReturnValue(peta);
  L.tileLayer.mockReturnValue({ addTo: jest.fn() });
  L.layerGroup.mockReturnValue({ addTo: () => ({ clearLayers: jest.fn() }) });
  L.circleMarker.mockImplementation(() => { const m = { bindTooltip: () => m, addTo: () => m }; return m; });
});

const titik = (n) => [{ lat: -7.8, lng: 110.4, jumlah: n, nama: 'DIY' }, { lat: -6.2, lng: 106.8, jumlah: 1, nama: 'DKI' }];

test('bingkai peta diatur ulang hanya bila posisi titik berubah', () => {
  const { rerender } = render(<PetaLokasi titik={titik(1)} />);
  expect(peta.fitBounds).toHaveBeenCalledTimes(1);
  rerender(<PetaLokasi titik={titik(1)} />);       // render ulang, data sama
  rerender(<PetaLokasi titik={titik(5)} />);       // hitungan bertambah, posisi sama
  expect(peta.fitBounds).toHaveBeenCalledTimes(1);
  rerender(<PetaLokasi titik={[...titik(5), { lat: -8.6, lng: 115.2, jumlah: 1, nama: 'Bali' }]} />);
  expect(peta.fitBounds).toHaveBeenCalledTimes(2);
});

test('lapisan peta dikurung agar tidak menutupi menu dan jendela situs', () => {
  render(<PetaLokasi titik={titik(1)} />);
  expect(screen.getByRole('region').style.isolation).toBe('isolate');
});
