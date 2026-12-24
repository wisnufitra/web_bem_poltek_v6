import React, { useState } from 'react';
import { initialsOf } from '../../utils/orgDirectory';
import { categoryGradClass } from './categoryMeta';

// Logo bulat. Logo kosong atau gagal dimuat jatuh ke inisial nama (lokal, tanpa layanan luar). Gambar dekoratif: nama selalu ada di sebelahnya.
export const OrgLogo = ({ nama, logo, kategori, size = 'md' }) => {
    const [failedSrc, setFailedSrc] = useState('');
    const showImg = !!logo && failedSrc !== logo;
    return (
        <span className={`org-logo org-logo--${size}`}>
            {showImg ? (
                <img className="org-logo-img" src={logo} alt="" loading="lazy" decoding="async" onError={() => setFailedSrc(logo)} />
            ) : (
                <span className={`org-logo-initials ${categoryGradClass(kategori)}`} aria-hidden="true">{initialsOf(nama)}</span>
            )}
        </span>
    );
};

// Foto anggota/pengurus; kosong atau rusak jatuh ke inisial. `className` menentukan ukuran (po-member-photo / po-modal-photo).
export const MemberPhoto = ({ nama, foto, className }) => {
    const [failedSrc, setFailedSrc] = useState('');
    if (foto && failedSrc !== foto) {
        return <img className={className} src={foto} alt="" loading="lazy" decoding="async" onError={() => setFailedSrc(foto)} />;
    }
    return <span className={`${className} po-member-initials`} aria-hidden="true">{initialsOf(nama)}</span>;
};

// Banner: gambar bila ada dan berhasil dimuat, jika tidak gradasi menurut kategori.
export const OrgBanner = ({ banner, kategori, className = '', children }) => {
    const [failedSrc, setFailedSrc] = useState('');
    const showImg = !!banner && failedSrc !== banner;
    return (
        <div className={`org-banner ${categoryGradClass(kategori)} ${className}`.trim()}>
            {showImg && <img className="org-banner-img" src={banner} alt="" loading="lazy" decoding="async" onError={() => setFailedSrc(banner)} />}
            {children}
        </div>
    );
};
