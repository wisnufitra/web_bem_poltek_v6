import React, { useState } from 'react';
import { useI18n } from '../i18n/I18nProvider';

const ImageSlider = ({ images }) => {
    const { t } = useI18n();
    const [currentIndex, setCurrentIndex] = useState(0);

    const goToPrevious = () => {
        const isFirstSlide = currentIndex === 0;
        const newIndex = isFirstSlide ? images.length - 1 : currentIndex - 1;
        setCurrentIndex(newIndex);
    };

    const goToNext = () => {
        const isLastSlide = currentIndex === images.length - 1;
        const newIndex = isLastSlide ? 0 : currentIndex + 1;
        setCurrentIndex(newIndex);
    };

    // Styles
    const sliderStyles = { position: 'relative', height: '400px', maxHeight: '60vw', minHeight: '220px', margin: '0 auto', marginBottom: '15px' };
    const imageStyles = { width: '100%', height: '100%', borderRadius: '8px', objectFit: 'contain', backgroundColor: '#e9eef2' };
    const arrowStyles = { position: 'absolute', top: '50%', transform: 'translateY(-50%)', fontSize: '45px', color: 'white', zIndex: 1, cursor: 'pointer', textShadow: '1px 1px 3px rgba(0,0,0,0.7)', background: 'none', border: 'none', padding: '8px 12px', lineHeight: 1 };
    const leftArrowStyles = { ...arrowStyles, left: '15px' };
    const rightArrowStyles = { ...arrowStyles, right: '15px' };
    const counterStyles = { position: 'absolute', bottom: '10px', right: '10px', color: 'white', backgroundColor: 'rgba(0,0,0,0.6)', padding: '2px 10px', borderRadius: '10px', fontSize: '14px' };

    if (!images || images.length === 0) {
        return null;
    }

    return (
        <div style={sliderStyles}>
            {images.length > 1 && <button type="button" aria-label={t('misc.slidePrev')} style={leftArrowStyles} onClick={goToPrevious}>&#10094;</button>}
            {images.length > 1 && <button type="button" aria-label={t('misc.slideNext')} style={rightArrowStyles} onClick={goToNext}>&#10095;</button>}
            <img loading="lazy" decoding="async" src={images[currentIndex]} alt={t('misc.slideAlt', { n: currentIndex + 1 })} style={imageStyles} />
            {images.length > 1 && <div style={counterStyles}>{currentIndex + 1} / {images.length}</div>}
        </div>
    );
};

export default ImageSlider;
