/* eslint-disable react/prop-types */
import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Home.css";
import NavBar from "../navbar/NavBar";
import openAxios from "../../api/axios";
import { getImageUrl, adaptiveBackground, adaptiveBackgroundFor } from "../../utils/imageUrl";
import StoreVisitCta from "../storescta/StoreVisitCta";
import Stories from "../stories/Stories";
// eslint-disable-next-line react/prop-types
// function Surrounding({ element }) {
//   return <div className="background-container">{element}</div>;
// }

function iconsWhite() {
  const icons = document.querySelectorAll(".icon-1");

  icons.forEach((icon) => {
    icon.style.filter = "brightness(1)";
  });

  const menuIcon = document.querySelectorAll(".menu-icon span");

  menuIcon.forEach((span) => {
    span.style.filter = "brightness(1)";
  });
}

function iconsDark() {
  const icons = document.querySelectorAll(".icon-1");

  icons.forEach((icon) => {
    icon.style.filter = "brightness(0)";
  });

  const menuIcon = document.querySelectorAll(".menu-icon span");

  menuIcon.forEach((span) => {
    span.style.filter = "brightness(0)";
  });
}

// Значки шапки светлые, пока на экране hero, и тёмные дальше. Раньше это
// тоже считалось на каждое движение прокрутки; теперь — по метке сцены.
const значкиШапки = (темно) => {
  const navbar = document.querySelector("#navbar-home");
  if (!navbar) return;

  if (темно) {
    iconsDark();
  } else {
    iconsWhite();
  }

  navbar.style.top = "0";
};

// Каждый пункт открывает главное меню — и сразу раскрывает тот раздел,
// в котором эта категория живёт. Так список на hero не расходится с меню.
// Пункт либо ведёт сразу в каталог, либо открывает нужное подменю:
// без подменю открывать меню бессмысленно — выглядит как «ничего не нажалось»
const HERO_CATEGORIES = [
  { label: 'Новые поступления', to: '/catalogue?category=new' },
  { label: 'Костюмы', submenu: 'clothing' },
  { label: 'Пиджаки', submenu: 'clothing' },
  { label: 'Рубашки', submenu: 'clothing' },
  { label: 'Брюки', submenu: 'clothing' },
  { label: 'Обувь', to: '/catalogue?category=shoes' },
  { label: 'Аксессуары', submenu: 'accessories' },
];

const openMenu = (submenu) =>
  window.dispatchEvent(new CustomEvent('mardan:open-menu', { detail: { submenu } }));

// Hero держится на месте первый экран прокрутки, пока снизу один за
// другим выходят пункты списка, и только потом уезжает вверх.
//
// Держит его браузер — обычным sticky, а не скриптом. Моменты появления
// пунктов ловят невидимые метки: браузер сам сообщает, когда метка ушла
// выше верхнего края. Обработчика на каждое движение прокрутки нет
// намеренно — именно он делал прокрутку тяжёлой.

// Из админки приходит ключ шрифта, а не название семейства: подставлять в
// стиль страницы строку из базы нельзя. Ключу соответствует класс, описанный
// в Home.css рядом с @font-face.
const FONT_CLASS = {
  halvar: 'hero-font--halvar',
  mellarose: 'hero-font--mellarose',
  serif: 'hero-font--serif',
  sans: 'hero-font--sans',
};

// Незнакомый ключ — возвращаемся к фирменному, а не остаёмся без шрифта
const шрифт = (ключ) => FONT_CLASS[ключ] || FONT_CLASS.halvar;

// Цвет задаётся в админке в свободной форме: #ffffff, #ffffff80 с
// прозрачностью, rgba(...). Формат намеренно не проверяем.
//
// Значение уходит свойством объекта стиля, а не строкой стиля. Браузер
// разбирает его как значение одного свойства color: неподходящее просто
// не применится, а новых правил из него не возникнет. Пустую строку не
// передаём вовсе, иначе она перебила бы цвет из таблицы стилей.
const цвет = (значение) => (значение ? { color: значение } : undefined);

// Размер из админки задан для обычного экрана (около 1440 точек). Отдаём его
// через clamp, чтобы на узких экранах строка уменьшалась сама, а не уезжала
// за край: нижняя граница — доля от заданного размера, средняя — та же
// величина в долях ширины окна.
const размер = (px, доляМин) => {
  const число = Number(px);
  if (!Number.isFinite(число) || число <= 0) return undefined;
  return {
    fontSize: `clamp(${Math.round(число * доляМин)}px, ${(число / 14.4).toFixed(2)}vw, ${число}px)`,
  };
};

// Доли подобраны так, чтобы значения по умолчанию (52 и 20) повторяли
// прежний вид страницы
const стильЗаголовка = (цветЗн, размерЗн) => ({ ...цвет(цветЗн), ...размер(размерЗн, 0.55) });
const стильПодзаголовка = (цветЗн, размерЗн) => ({ ...цвет(цветЗн), ...размер(размерЗн, 0.75) });

const HeroSection = ({
  heroSlot,
  heroCaption,
  heroSubtitle,
  heroCaptionColor,
  heroSubtitleColor,
  heroCategoriesColor,
  heroFirstCategoryColor,
  heroFont,
  heroSubtitleFont,
  heroCaptionSize,
  heroSubtitleSize,
  heroOverlayColor,
  heroOverlayStrength,
  heroOverlayTopColor,
  heroOverlayTopStrength,
  heroRef,
  метки,
  видно,
}) => {
  const navigate = useNavigate();
  // Затемнение рисует псевдоэлемент, своего стиля в разметке у него нет —
  // поэтому цвет и силу передаём переменными на родителя.
  const сила = Number(heroOverlayStrength);
  const силаСверху = Number(heroOverlayTopStrength);
  // Фото для компьютера и для телефона приходят из админки отдельно;
  // какое показать, решает медиазапрос в index.css.
  const фон = adaptiveBackgroundFor(heroSlot);
  const heroStyle = {
    ...(фон.style || {}),
    ...(heroOverlayColor ? { '--hero-overlay': heroOverlayColor } : {}),
    '--hero-overlay-strength': Number.isFinite(сила) ? сила / 100 : 1,
    ...(heroOverlayTopColor ? { '--hero-overlay-top': heroOverlayTopColor } : {}),
    '--hero-overlay-top-strength': Number.isFinite(силаСверху) ? силаСверху / 100 : 0,
  };

  return (
    <div className="hero-pin-wrap" ref={heroRef}>
      {/* Метки появления пунктов: стоят через равные доли первого экрана */}
      {HERO_CATEGORIES.slice(1).map((c, i) => (
        <div
          key={c.label}
          className="hero-mark"
          style={{ '--mark': i + 1 }}
          ref={(эл) => { метки.current[i] = эл; }}
        />
      ))}
      <div className="hero-fixed">
        <div className={`hero-picture ${фон.className}`} style={heroStyle}></div>
        {/* Заголовок, подзаголовок, их цвета и шрифт задаются в админке.
            Пустые строки не выводим вовсе, чтобы не оставлять отступ. */}
        {(heroCaption || heroSubtitle) && (
          <div className="hero-caption-block">
            {heroCaption && (
              <p
                className={`hero-caption ${шрифт(heroFont)}`}
                style={стильЗаголовка(heroCaptionColor, heroCaptionSize)}
              >
                {heroCaption}
              </p>
            )}
            {heroSubtitle && (
              <p
                className={`hero-subtitle ${шрифт(heroSubtitleFont)}`}
                style={стильПодзаголовка(heroSubtitleColor, heroSubtitleSize)}
              >
                {heroSubtitle}
              </p>
            )}
          </div>
        )}
        <nav className="hero-section-menu">
          {HERO_CATEGORIES.map((c, i) => (
            <button
              key={c.label}
              type="button"
              className={`hero-nav-item ${i < видно ? 'is-shown' : ''}`}
              // Первый пункт можно выделить своим цветом — например,
              // когда вверху списка стоит акция. Пусто в админке —
              // берём цвет остальных пунктов.
              style={цвет((i === 0 && heroFirstCategoryColor) || heroCategoriesColor)}
              onClick={() => (c.to ? navigate(c.to) : openMenu(c.submenu))}
            >
              {c.label}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
};

const CollectionTile = ({ to, submenu, label, фон }) => {
  const Tag = submenu ? 'button' : Link;
  const props = submenu
    ? {
        type: 'button',
        onClick: () => openMenu(submenu),
      }
    : { to };

  return (
  <Tag {...props} className="collection-section">
    <div
      className={`collection-image-full ${фон.className}`}
      style={{
        ...(фон.style || {}),
        backgroundColor: фон.className ? 'transparent' : '#1a1a1a',
      }}
    >
      <div className="collection-overlay">
        <div className="collection-cta">{label}</div>
      </div>
    </div>
  </Tag>
  );
};

// Фраза ломается по-разному: на узком экране первая строка короче
const MOTTO_LINES_WIDE = [
  'Ежедневный комфорт — не компромисс,',
  'а основа хорошего стиля.',
];

const MOTTO_LINES_NARROW = [
  'Ежедневный комфорт',
  'не компромисс, а основа хорошего стиля.',
];

const MOTTO_QUERY = '(max-width: 768px)';

// Срабатывает один раз, когда блок доходит до экрана
const useInView = (threshold = 0.4) => {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setInView(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        setInView(true);
        observer.disconnect();
      },
      { threshold }
    );
    observer.observe(el);

    return () => observer.disconnect();
  }, [threshold]);

  return [ref, inView];
};

// Строки проявляются по очереди, сверху вниз
const Motto = () => {
  const [ref, inView] = useInView(0.5);
  const [narrow, setNarrow] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(MOTTO_QUERY).matches
  );

  useEffect(() => {
    const query = window.matchMedia(MOTTO_QUERY);
    const onChange = (e) => setNarrow(e.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const lines = narrow ? MOTTO_LINES_NARROW : MOTTO_LINES_WIDE;

  return (
    <p className={`home-motto-text ${inView ? 'in' : ''}`} ref={ref}>
      {lines.map((line, i) => (
        <span
          key={line}
          className="home-reveal home-motto-line"
          style={{ transitionDelay: `${i * 160}ms` }}
        >
          {line}
        </span>
      ))}
    </p>
  );
};

const HomeSections = ({ images, giftBoxImage }) => {
  const слот = (imageType) => images.find((i) => i.image_type === imageType);
  const фон = (imageType) => adaptiveBackgroundFor(слот(imageType));

  return (
    <div className="home-stack">
      {/* Лента сторис; если их нет, компонент ничего не рисует */}
      <Stories />

      <section className="home-row">
        <CollectionTile to="/catalogue?category=suits&subcategory=set" label="Костюмы" фон={фон('section1')} />
        <CollectionTile submenu="outerwear" label="Верхняя одежда" фон={фон('section2')} />
      </section>

      <section className="home-row">
        <CollectionTile to="/catalogue?category=knitwear" label="Трикотаж и свитера" фон={фон('section4')} />
        {/* Слот из админки главнее: иначе фото бокса перебивало бы то, что
            загрузили в «Главная: Подарочный гид» */}
        <CollectionTile
          to="/gift-guide"
          label="Подарочный гид"
          фон={слот('section5') ? фон('section5') : adaptiveBackground(giftBoxImage)}
        />
      </section>

      <section className="home-motto">
        <Motto />
      </section>

      <StoreVisitCta slot={слот('section6') || null} />
    </div>
  );
};

export default function Home() {
  const [images, setImages] = useState([]);
  const [giftBoxImage, setGiftBoxImage] = useState(null);
  // Hero держит экран, пока прокрутка разворачивает список категорий:
  // 1 категория в самом верху → все к концу закреплённого участка.
  const heroRef = useRef(null);
  // Сколько пунктов списка уже вышло. Первый виден всегда.
  const [видно, setВидно] = useState(1);
  const метки = useRef([]);

  const heroSlot = images.find(img => img.image_type === 'hero');

  useEffect(() => {
    // Пункт выходит, когда его метка уходит выше верхнего края экрана.
    // Прокрутили обратно — метка возвращается, и пункт уходит следом.
    const наблюдатели = метки.current.map((эл, i) => {
      if (!эл) return null;
      const наблюдатель = new IntersectionObserver(
        ([запись]) => {
          const прошли = запись.boundingClientRect.top <= 0;
          setВидно((прежде) => (прошли ? Math.max(прежде, i + 2) : Math.min(прежде, i + 1)));
        },
        { threshold: 0 }
      );
      наблюдатель.observe(эл);
      return наблюдатель;
    });

    return () => наблюдатели.forEach((н) => н && н.disconnect());
  }, []);

  useEffect(() => {
    // Значки шапки светлые, пока на экране hero, и тёмные дальше. Считает
    // это браузер сам, когда hero уходит с экрана.
    const элемент = heroRef.current;
    if (!элемент || typeof IntersectionObserver === 'undefined') {
      значкиШапки(false);
      return undefined;
    }

    const наблюдатель = new IntersectionObserver(
      ([запись]) => значкиШапки(!запись.isIntersecting),
      { threshold: 0 }
    );
    наблюдатель.observe(элемент);

    return () => наблюдатель.disconnect();
  }, []);

  useEffect(() => {
    // Загружаем изображения с API
    const fetchImages = async () => {
      try {
        const response = await openAxios.get('/api/homepage-images/');
        console.log('Loaded images:', response.data);
        setImages(response.data);
      } catch (error) {
        console.error('Ошибка загрузки изображений:', error);
      }
    };

    // Фото для блока «Подарочный гид» — вторая карточка подарочного бокса
    const fetchGiftBox = async () => {
      try {
        const response = await openAxios.get('/api/giftboxes/');
        const box = response.data.find((b) => b.image2);
        if (box) setGiftBoxImage(getImageUrl(box.image2));
      } catch (error) {
        console.error('Ошибка загрузки подарочного бокса:', error);
      }
    };

    fetchImages();
    fetchGiftBox();
  }, []);

  return (
    <>
      <NavBar forHome={true}>
        <span></span>
        <span></span>
      </NavBar>
      <HeroSection
        heroSlot={heroSlot}
        heroCaption={heroSlot?.caption || ''}
        heroSubtitle={heroSlot?.subtitle || ''}
        heroCaptionColor={heroSlot?.caption_color || ''}
        heroSubtitleColor={heroSlot?.subtitle_color || ''}
        heroCategoriesColor={heroSlot?.categories_color || ''}
        heroFirstCategoryColor={heroSlot?.first_category_color || ''}
        heroFont={heroSlot?.caption_font || 'halvar'}
        heroSubtitleFont={heroSlot?.subtitle_font || 'halvar'}
        heroCaptionSize={heroSlot?.caption_size}
        heroSubtitleSize={heroSlot?.subtitle_size}
        heroOverlayColor={heroSlot?.overlay_color || ''}
        heroOverlayStrength={heroSlot?.overlay_strength}
        heroOverlayTopColor={heroSlot?.overlay_top_color || ''}
        heroOverlayTopStrength={heroSlot?.overlay_top_strength}
        heroRef={heroRef}
        метки={метки}
        видно={видно}
      />
      <HomeSections images={images} giftBoxImage={giftBoxImage} />
    </>
  );
}
