import { useId, type CSSProperties } from 'react';
import { useMediaQuery } from '../game/use-media-query';

// All landmarks are in the corresponding JPEG's coordinates. The join is below
// the lowest piece of carried kit; motion tapers to zero at the pinned row.
interface Figure {
  outline: string;
  left: number;
  right: number;
  top: number;
  join: number;
  pin: number;
  amplitude: number;
}

const landscape = {
  width: 1536, height: 1024, image: '/images/menu/operations-hub.jpg?v=field-kit',
  far: {
    left: 290, right: 490, top: 438, join: 701, pin: 766, amplitude: .65,
    outline: 'M372 477 L377 461 388 451 408 450 428 457 437 467 440 487 432 501 433 510 453 516 465 533 472 551 478 593 473 611 459 622 466 654 468 679 467 708 478 765 439 769 419 713 409 751 408 768 360 768 367 720 361 712 367 675 371 645 361 659 343 667 334 679 324 683 306 698 301 697 317 668 322 642 340 617 321 637 320 629 345 594 353 587 359 563 368 538 377 523 389 516 392 507 380 498 Z',
  },
  near: {
    left: 635, right: 1030, top: 232, join: 785, pin: 894, amplitude: 1,
    outline: 'M750 286 L757 262 775 252 783 260 806 248 852 245 880 254 907 273 921 296 928 333 918 344 917 360 900 367 910 394 938 401 962 414 986 440 1008 482 1004 507 1016 552 1010 575 1017 608 1009 638 989 666 969 692 945 708 953 749 943 763 960 894 832 894 813 845 795 894 670 894 677 852 693 777 687 769 696 722 704 692 714 686 713 668 688 663 667 652 649 623 658 589 663 561 687 532 704 491 720 462 740 441 771 419 800 409 809 398 807 386 789 382 778 358 769 331 760 323 758 299 Z',
  },
};

const portrait = {
  width: 1024, height: 1536, image: '/images/menu/operations-hub-portrait.jpg?v=field-kit',
  far: {
    left: 660, right: 808, top: 250, join: 432, pin: 479, amplitude: .54,
    outline: 'M712 283 L717 272 732 263 747 263 759 270 766 285 765 294 756 304 775 314 788 329 794 349 791 369 780 381 781 399 787 409 792 445 794 479 765 479 753 435 746 472 745 479 716 479 715 453 719 430 716 424 722 392 712 401 698 403 677 420 673 419 686 397 689 380 700 366 683 374 687 365 702 348 708 329 717 316 725 311 726 303 718 297 Z',
  },
  near: {
    left: 523, right: 785, top: 613, join: 972, pin: 1070, amplitude: .9,
    outline: 'M587 657 L593 636 609 627 617 636 639 628 664 626 687 634 701 647 707 669 710 691 697 708 693 726 713 728 730 738 748 762 761 788 771 819 769 860 765 878 751 898 729 918 725 940 722 952 725 965 730 983 740 1070 646 1070 637 1013 616 1070 547 1070 554 1019 560 977 570 955 562 955 570 924 581 906 562 903 544 887 535 870 539 837 553 810 568 778 580 762 608 748 615 737 627 731 630 722 617 723 610 711 604 688 596 682 596 665 Z',
  },
};

// Each pose specifies horizontal weight transfer, vertical lift and a slight lean.
// Hands, vest, rifle and helmet share the upper transform. The lower band meets
// that transform at the join and meets the original painting at the pinned row.
function pose(figure: Figure, lower: boolean, shift: number, lift: number, lean: number) {
  const dx = shift * figure.amplitude;
  const dy = lift * figure.amplitude * .65;
  const stretch = 1 - lift * .0008;
  if (!lower) {
    const x = 100 * dx / (figure.right - figure.left);
    const y = 100 * dy / (figure.join - figure.top);
    return `translate(${x}%,${y}%) matrix(1,0,${lean},${stretch},0,0)`;
  }
  const span = figure.join - figure.pin;
  return `matrix(1,0,${dx / span},${1 + dy / span},0,0)`;
}

function Soldier({ figure, id, art, painting, near }: {
  figure: Figure; id: string; art: string; painting: typeof landscape; near: boolean;
}) {
  const width = figure.right - figure.left;
  return <div className={near ? 'mural-soldier-near' : 'mural-soldier-far'}>
    <svg width="0" height="0" aria-hidden="true"><defs>
      {/* Carry a feathered margin of paint past the resting silhouette at full inhale. */}
      <mask id={id + '-mask'} maskUnits="userSpaceOnUse" x={figure.left} y={figure.top} width={width} height={figure.pin - figure.top}>
        <path d={figure.outline} fill="white" stroke="white" strokeWidth="15" strokeLinejoin="round" filter={`url(#${art}-feather)`} />
      </mask>
      <g id={id + '-cutout'} mask={`url(#${id}-mask)`}><use href={'#' + art} /></g>
    </defs></svg>
    {['upper', 'lower'].map(band => {
      const lower = band === 'lower';
      const top = lower ? figure.join : figure.top;
      const height = (lower ? figure.pin : figure.join) - top;
      const style = {
        left: `${100 * figure.left / painting.width}%`,
        top: `${100 * top / painting.height}%`,
        width: `${100 * width / painting.width}%`,
        height: `${100 * height / painting.height}%`,
        '--inhale': pose(figure, lower, .7, -3.1, -.0023),
        '--settle': pose(figure, lower, 1.7, .15, -.0008),
        '--next-inhale': pose(figure, lower, -.8, -2.6, .0018),
      } as CSSProperties;
      return <div key={band} className="mural-soldier-band" style={style}>
        <svg width="100%" height="100%" viewBox={`${figure.left} ${top} ${width} ${height}`} preserveAspectRatio="none">
          <use href={'#' + id + '-cutout'} />
        </svg>
      </div>;
    })}
  </div>;
}

export default function MuralSoldiers() {
  const id = useId();
  const stacked = useMediaQuery('(max-width:700px), (max-width:1000px) and (max-aspect-ratio:1/1)');
  const motion = useMediaQuery('(prefers-reduced-motion:no-preference)');
  if (!motion) return null;
  const painting = stacked ? portrait : landscape;
  return <div className="mural-soldiers" aria-hidden="true">
    <svg width="0" height="0"><defs>
      <image id={id} href={painting.image} width={painting.width} height={painting.height} />
      <filter id={id + '-feather'}><feGaussianBlur stdDeviation="1.5" /></filter>
    </defs></svg>
    <Soldier id={id + '-far'} art={id} painting={painting} figure={painting.far} near={false} />
    <Soldier id={id + '-near'} art={id} painting={painting} figure={painting.near} near />
  </div>;
}
