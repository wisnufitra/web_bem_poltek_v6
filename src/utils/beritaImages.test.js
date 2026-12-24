import { isDataImage, countDataImages, dataImageBytes, dataUrlToBlob, cardImage } from './beritaImages';

test('mengenali dan menghitung gambar base64', () => {
  const list = ['data:image/jpeg;base64,AAAA', 'https://drive.google.com/thumbnail?id=x&sz=w1920', 'data:image/png;base64,BB'];
  expect(isDataImage(list[0])).toBe(true);
  expect(isDataImage(list[1])).toBe(false);
  expect(isDataImage(null)).toBe(false);
  expect(countDataImages(list)).toBe(2);
  expect(countDataImages(undefined)).toBe(0);
  expect(dataImageBytes(list)).toBe(list[0].length + list[2].length);
});

test('dataUrlToBlob menjaga tipe dan isi', async () => {
  const blob = dataUrlToBlob('data:image/png;base64,' + btoa('halo'));
  expect(blob.type).toBe('image/png');
  expect(blob.size).toBe(4);
});

test('cardImage hanya memperkecil thumbnail Drive', () => {
  expect(cardImage('https://drive.google.com/thumbnail?id=abc&sz=w1920')).toBe('https://drive.google.com/thumbnail?id=abc&sz=w640');
  expect(cardImage('https://drive.google.com/thumbnail?id=abc&sz=w1920', 1280)).toBe('https://drive.google.com/thumbnail?id=abc&sz=w1280');
  expect(cardImage('https://drive.google.com/thumbnail?id=abc')).toBe('https://drive.google.com/thumbnail?id=abc&sz=w640');
  expect(cardImage('https://example.com/a.jpg')).toBe('https://example.com/a.jpg');
  expect(cardImage('data:image/jpeg;base64,AA')).toBe('data:image/jpeg;base64,AA');
  expect(cardImage(undefined)).toBe('');
});
