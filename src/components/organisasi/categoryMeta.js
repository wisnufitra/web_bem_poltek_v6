// Label dan kelas gaya per kategori organisasi. Kunci kamus ditulis lengkap di sini (bukan dirangkai) supaya mudah dicari dan diperiksa.
import { isKnownCategory } from '../../utils/orgProfile';

export const CATEGORY_LABEL_KEYS = {
    BEM: 'directory.category.BEM',
    DPM: 'directory.category.DPM',
    MM: 'directory.category.MM',
    HIMA: 'directory.category.HIMA',
    UKM: 'directory.category.UKM',
};

export const CATEGORY_CHIP_KEYS = {
    BEM: 'directory.chip.BEM',
    DPM: 'directory.chip.DPM',
    MM: 'directory.chip.MM',
    HIMA: 'directory.chip.HIMA',
    UKM: 'directory.chip.UKM',
};

// Kategori tak dikenal ditampilkan apa adanya dengan warna netral.
export const categoryLabel = (t, kategori) => (isKnownCategory(kategori) ? t(CATEGORY_LABEL_KEYS[kategori]) : String(kategori || ''));
export const categoryBadgeClass = (kategori) => (isKnownCategory(kategori) ? `org-cat-${kategori.toLowerCase()}` : 'org-cat-other');
export const categoryGradClass = (kategori) => (isKnownCategory(kategori) ? `org-grad-${kategori.toLowerCase()}` : 'org-grad-other');
