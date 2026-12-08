import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  Leaf,
  Minus,
  Plus,
  Star,
  Utensils,
} from 'lucide-react';
import { useState } from 'react';
import {
  CATEGORY_TILES,
  FILTER_OPTIONS,
  HERO_IMAGE,
  STORY_IMAGE,
  formatCurrency,
  type CartItem,
  type Dish,
  type DishCategory,
} from '../data/menu';
import type { NavSection } from './Header';

interface HomeViewProps {
  dishes: Dish[];
  activeFilter: 'All' | DishCategory;
  cartItems: CartItem[];
  onSelectFilter: (filter: 'All' | DishCategory) => void;
  onAddToCart: (dish: Dish) => void;
  onUpdateQuantity: (id: string, delta: number) => void;
  onNavigateSection: (section: NavSection) => void;
}

export function HomeView({
  dishes,
  activeFilter,
  cartItems,
  onSelectFilter,
  onAddToCart,
  onUpdateQuantity,
  onNavigateSection,
}: HomeViewProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [storyImgFailed, setStoryImgFailed] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const visibleDishes =
    activeFilter === 'All'
      ? dishes
      : dishes.filter((dish) => dish.category === activeFilter);

  const getCartQuantity = (dishId: string) =>
    cartItems.find((item) => item.id === dishId)?.quantity ?? 0;

  const handleCategoryClick = (filter: DishCategory) => {
    onSelectFilter(filter);
    onNavigateSection('menu');
  };

  return (
    <div>
      {/* Hero Section */}
      <section
        id="home"
        className="relative flex min-h-[430px] scroll-mt-[84px] items-center overflow-hidden bg-[#e6e8df] sm:min-h-[465px]"
      >
        <div className="pointer-events-none absolute inset-y-0 right-0 left-0 md:left-[40%]">
          {!heroImgFailed ? (
            <img
              src={HERO_IMAGE}
              alt="Freshly plated salmon, green beans, grains, and cherry tomatoes"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="h-full w-full object-cover object-[center_48%]"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-[#d9dfd2] to-[#c7d0c0]" />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#e6e8df]/95 via-[#e6e8df]/85 to-[#e6e8df]/25 md:from-[#e6e8df] md:via-[#e6e8df]/22 md:to-[#1b261e]/10"
          />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-[1180px] px-5 py-12 sm:px-[5.5vw] md:px-8 md:py-14">
          <div className="max-w-[490px] pr-12 sm:pr-0">
            <p className="text-[10px] font-bold tracking-[0.2em] text-[#355b48] uppercase">
              A neighborhood kitchen
            </p>
            <h1 className="mt-3.5 font-serif text-[clamp(2.5rem,6vw,3.95rem)] leading-[1.08] font-medium tracking-[-0.035em] text-[#263d32] [text-wrap:balance]">
              Good food.
              <br />
              <em className="font-medium text-[#d78c50]">Good mood.</em>
            </h1>
            <p className="mt-4 max-w-[390px] text-[14px] leading-[1.75] text-[#4e5b52]">
              Thoughtful, feel-good food made with the good stuff.
              <br className="hidden sm:inline" /> From our kitchen to wherever you are.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-5 sm:gap-6">
              <button
                type="button"
                onClick={() => onNavigateSection('menu')}
                className="inline-flex min-h-[46px] items-center gap-2.5 rounded-[3px] bg-[#355b48] px-6 py-3 text-[12px] font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#263d32]"
              >
                <span>Explore the menu</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#story"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateSection('story');
                }}
                className="inline-flex min-h-[40px] items-center border-b border-[#8da092] pb-1 text-[12px] font-semibold text-[#355b48] transition-colors hover:border-[#263d32] hover:text-[#263d32]"
              >
                A little about us
              </a>
            </div>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="absolute right-4 bottom-4 z-10 grid h-[76px] w-[76px] rotate-9 place-content-center rounded-full bg-[#e59a5a] text-center font-serif text-[12px] leading-[1.05] font-medium text-white sm:right-[7.5%] sm:bottom-8 sm:h-[108px] sm:w-[108px] sm:text-[17px]"
        >
          Made with
          <small className="mt-0.5 block font-sans text-[6.5px] font-semibold tracking-[0.14em] uppercase sm:mt-1 sm:text-[8px]">
            the good stuff
          </small>
          <span className="mt-0.5 text-[9px] sm:text-[11px]">✦</span>
        </div>
      </section>

      {/* Feature Strip */}
      <div className="border-b border-[#e9e6dc] bg-[#fffefa] px-4 py-4 sm:px-[5.5vw] md:px-8">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[11px] font-medium text-[#596960] sm:gap-14 md:gap-24">
          <div className="flex items-center gap-2">
            <Leaf className="h-4 w-4 text-[#e59a5a]" aria-hidden="true" />
            <span>Fresh, local ingredients</span>
          </div>
          <div className="flex items-center gap-2">
            <Utensils className="h-4 w-4 text-[#e59a5a]" aria-hidden="true" />
            <span>Thoughtfully made</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#e59a5a]" aria-hidden="true" />
            <span>At your door in 30 mins</span>
          </div>
        </div>
      </div>

      {/* Category Strip */}
      <section className="mx-auto max-w-[1120px] px-5 py-14 sm:px-[5.5vw] md:px-8 md:py-[68px]">
        <div className="mb-7 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-bold tracking-[0.2em] text-[#355b48] uppercase">
              Find your kind of delicious
            </p>
            <h2 className="mt-2 font-serif text-[30px] leading-[1.15] font-medium tracking-[-0.025em] text-[#263d32] sm:text-[36px]">
              What sounds good?
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectFilter('All');
              onNavigateSection('menu');
            }}
            className="inline-flex min-h-[36px] items-center gap-1.5 border-b border-[#8da092] pb-1 text-[12px] font-semibold text-[#355b48] transition-colors hover:border-[#263d32] hover:text-[#263d32]"
          >
            <span>See everything</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-4">
          {CATEGORY_TILES.map((category) => (
            <button
              key={category.name}
              type="button"
              onClick={() => handleCategoryClick(category.filter)}
              className="group relative flex min-h-[145px] w-full items-end overflow-hidden rounded-[4px] bg-[#d6ddd2] text-left sm:min-h-[165px]"
            >
              {!failedImages[category.name] ? (
                <img
                  src={category.image}
                  alt={category.name}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [category.name]: true }))
                  }
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="absolute inset-0 bg-[#355b48]" />
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#1c2c23]/80 via-[#1c2c23]/20 to-transparent transition-opacity duration-200 group-hover:opacity-85"
              />
              <div className="relative z-10 px-3.5 py-3.5 text-white sm:px-[18px] sm:py-4">
                <h3 className="font-serif text-[17px] leading-tight font-medium sm:text-[20px]">
                  {category.name}
                </h3>
                <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-[#e9eee8]">
                  {category.note}
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Menu Section */}
      <section id="menu" className="w-full scroll-mt-[84px] bg-[#efeee6] py-14 md:py-[68px]">
        <div className="mx-auto max-w-[1120px] px-5 sm:px-[5.5vw] md:px-8">
          <div className="mb-7 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-[10px] font-bold tracking-[0.2em] text-[#355b48] uppercase">
                A little something for everyone
              </p>
              <h2 className="mt-2 font-serif text-[30px] leading-[1.15] font-medium tracking-[-0.025em] text-[#263d32] sm:text-[36px]">
                Made fresh, just for you.
              </h2>
            </div>
            <p className="max-w-[375px] text-[12px] leading-[1.7] text-[#738078]">
              Seasonal ingredients, familiar favorites, and a few lovely surprises. Everything is
              made in our kitchen, every day.
            </p>
          </div>

          {/* Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter menu by category"
            className="mb-6 flex flex-wrap items-center gap-2"
          >
            {FILTER_OPTIONS.map((category) => {
              const isSelected = activeFilter === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectFilter(category)}
                  className={`min-h-[38px] shrink-0 rounded-full border px-4 py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                    isSelected
                      ? 'border-[#355b48] bg-[#355b48] text-white'
                      : 'border-[#d6d9ce] bg-transparent text-[#69756e] hover:border-[#355b48] hover:bg-[#355b48] hover:text-white'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {/* Product Grid */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleDishes.map((dish) => {
              const qtyInBag = getCartQuantity(dish.id);
              const isSoldOut = dish.available === false;
              return (
                <article
                  key={dish.id}
                  className="group flex flex-col overflow-hidden rounded-[4px] bg-[#fffefa]"
                >
                  <div className="relative h-[204px] w-full overflow-hidden bg-[#dfe2d9]">
                    {!failedImages[dish.id] ? (
                      <img
                        src={dish.image}
                        alt={dish.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [dish.id]: true }))
                        }
                        className={`h-full w-full object-cover transition-transform duration-300 ${
                          isSoldOut ? 'opacity-65 grayscale-[35%]' : 'group-hover:scale-[1.04]'
                        }`}
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-[#e6e8df] p-4 text-center text-[#355b48]">
                        <Utensils className="mb-2 h-6 w-6 opacity-70" />
                        <span className="font-serif text-base">{dish.name}</span>
                      </div>
                    )}
                    <span className="absolute top-3 left-3 rounded-[2px] bg-[#f6f3eb] px-2.5 py-1.5 text-[9px] font-semibold tracking-[0.06em] text-[#355b48] uppercase">
                      {isSoldOut ? 'Sold out' : dish.tag}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between px-[18px] pt-4 pb-[18px]">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-serif text-[19px] leading-snug font-medium text-[#263d32]">
                          {dish.name}
                        </h3>
                        <span className="shrink-0 pt-0.5 text-[13px] font-bold tabular-nums text-[#355b48]">
                          {formatCurrency(dish.price)}
                        </span>
                      </div>
                      <p className="mt-2 min-h-[34px] text-[11px] leading-[1.6] text-[#738078]">
                        {dish.description}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] tabular-nums">
                        <Star
                          className="h-3 w-3 fill-[#cc8f50] text-[#cc8f50]"
                          aria-hidden="true"
                        />
                        <span className="font-medium text-[#cc8f50]">{dish.rating}</span>
                        <span className="text-[#7d877f]">({dish.reviewCount})</span>
                      </span>

                      {isSoldOut ? (
                        <span className="inline-flex min-h-[36px] shrink-0 items-center rounded-[2px] border border-[#e9e6dc] bg-[#f6f3eb] px-3 py-1.5 text-[11px] font-semibold text-[#7d877f]">
                          Sold out
                        </span>
                      ) : qtyInBag > 0 ? (
                        <div className="inline-flex min-h-[36px] items-center rounded-[2px] border border-[#355b48] bg-[#f6f3eb]">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(dish.id, -1)}
                            aria-label={
                              qtyInBag === 1
                                ? `Remove ${dish.name} from bag`
                                : `Decrease ${dish.name} quantity`
                            }
                            className="grid h-9 w-8 place-items-center text-[#355b48] transition-colors hover:bg-[#355b48] hover:text-white"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-[24px] text-center text-[11px] font-semibold tabular-nums text-[#263d32]">
                            {qtyInBag}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(dish.id, 1)}
                            aria-label={`Increase ${dish.name} quantity`}
                            className="grid h-9 w-8 place-items-center text-[#355b48] transition-colors hover:bg-[#355b48] hover:text-white"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onAddToCart(dish)}
                          className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-[2px] border border-[#d5ddd3] bg-transparent px-3 py-1.5 text-[11px] font-semibold text-[#355b48] whitespace-nowrap transition-colors hover:border-[#355b48] hover:bg-[#355b48] hover:text-white"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                          <span>Add to bag</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Story Section */}
      <section
        id="story"
        className="mx-auto grid max-w-[1120px] scroll-mt-[84px] grid-cols-1 items-center gap-10 px-5 py-14 sm:px-[5.5vw] md:grid-cols-2 md:gap-[60px] md:px-8 md:py-[72px]"
      >
        <div className="relative sm:mr-3">
          <div className="h-[270px] w-full overflow-hidden bg-[#d8ded5] sm:h-[335px]">
            {!storyImgFailed ? (
              <img
                src={STORY_IMAGE}
                alt="A warm, sunlit home kitchen with someone stirring a bright orange pot on the stove"
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={() => setStoryImgFailed(true)}
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#e6e8df] font-serif text-lg text-[#355b48]">
                Saffron &amp; Stone Kitchen
              </div>
            )}
          </div>
          <div
            aria-hidden="true"
            className="absolute right-2 -bottom-4 grid h-20 w-20 place-content-center rounded-full bg-[#e59a5a] text-center font-serif text-[13px] leading-tight text-white sm:-right-5 sm:-bottom-5 sm:h-24 sm:w-24 sm:text-[15px]"
          >
            Good food
            <small className="mt-0.5 block font-sans text-[7px] font-semibold tracking-[0.12em] sm:text-[8px]">
              since 2018
            </small>
            <span className="mt-0.5 text-xs">✦</span>
          </div>
        </div>

        <div>
          <p className="text-[10px] font-bold tracking-[0.2em] text-[#355b48] uppercase">
            From our kitchen, with love
          </p>
          <h2 className="mt-2.5 font-serif text-[30px] leading-[1.15] font-medium tracking-[-0.025em] text-[#263d32] [text-wrap:balance] sm:text-[38px]">
            Food tastes better when it feels like home.
          </h2>
          <p className="mt-4 text-[12px] leading-[1.9] text-[#738078]">
            We started Saffron &amp; Stone with one simple idea: everyday food should be something
            to look forward to. So we cook from scratch, shop close to home, and put a little
            extra care into every plate.
          </p>
          <button
            type="button"
            onClick={() => onNavigateSection('menu')}
            className="mt-5 inline-flex min-h-[36px] items-center gap-1.5 border-b border-[#8da092] pb-1 text-[12px] font-semibold text-[#355b48] transition-colors hover:border-[#263d32] hover:text-[#263d32]"
          >
            <span>Come see what&apos;s cooking</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    </div>
  );
}
