import { Image } from 'expo-image';
import { wordImages } from '../../../../../../shared/assets/wordArt/images';
import { wordPictureKey } from '../utils/wordPicture';
import type { ReactNode } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

// Figma Make WordIllustration artwork and additional lesson illustrations.
const artwork: Record<string, ReactNode> = {
  tea: <>
    <Ellipse cx="80" cy="111" rx="61" ry="12" fill="#6AABA3" />
    <Path d="M25 61Q33 117 80 115Q127 117 135 61Z" fill="#42B7A5" />
    <Ellipse cx="80" cy="61" rx="55" ry="17" fill="#E4FFF9" />
    <Ellipse cx="80" cy="64" rx="48" ry="12" fill="#C47735" />
    <Path d="M61 66Q68 45 93 57Q79 71 61 66" fill="#A6D952" />
    <Path d="M62 40C50 26 76 23 63 10M89 38C76 26 104 21 93 13" stroke="#61BFB0" strokeWidth="5" strokeLinecap="round" fill="none" />
    <Path d="M43 82Q48 94 58 97" stroke="#84DCC9" strokeWidth="6" strokeLinecap="round" />
  </>,
  cup: <>
    <Path d="M105 54C152 33 151 100 107 97" stroke="#DC8143" strokeWidth="12" fill="none" />
    <Path d="M27 35H116L110 104Q108 122 72 122Q36 122 34 104Z" fill="#F6B352" />
    <Ellipse cx="71.5" cy="35" rx="44.5" ry="12" fill="#FFE1A2" />
    <Ellipse cx="71.5" cy="35" rx="36" ry="7" fill="#BB6935" />
    <Path d="M45 56L48 94" stroke="#FFDA88" strokeWidth="7" strokeLinecap="round" />
    <Path d="M79 96Q50 77 66 68Q74 64 79 72Q88 60 96 71Q103 81 79 96Z" fill="#FFFAEA" />
  </>,
  pear: <>
    <Path d="M77 39Q73 20 89 10" stroke="#6D5133" strokeWidth="7" fill="none" strokeLinecap="round" />
    <Path d="M78 28Q51 29 49 8Q72 5 78 28Z" fill="#489462" />
    <Path d="M79 28C55 28 66 51 43 72C20 97 45 126 79 124C115 126 140 98 116 72C95 51 103 28 79 28Z" fill="#B0CD51" />
    <Path d="M48 97Q47 85 59 76" stroke="#E6F299" strokeWidth="9" fill="none" strokeLinecap="round" />
    <Circle cx="97" cy="97" r="3" fill="#83A336" /><Circle cx="105" cy="86" r="2" fill="#83A336" />
  </>,
  grape: <>
    <Path d="M79 47Q78 25 95 14" fill="none" stroke="#635A37" strokeWidth="6" strokeLinecap="round" />
    <Path d="M82 34Q72 4 43 15Q51 41 82 34Z" fill="#70B55C" />
    <Path d="M83 35Q103 12 124 30Q107 50 83 35Z" fill="#429567" />
    {[[48,54],[80,51],[112,54],[63,80],[96,80],[80,106],[80,68]].map(([cx, cy], index) => <G key={index}>
      <Circle cx={cx} cy={cy} r="18" fill={['#8056AC','#A371C8','#925FBE'][index % 3]} />
      <Circle cx={cx - 5} cy={cy - 6} r="4" fill="#D6A6E9" />
    </G>)}
  </>,
  apple: <>
    <Path
        d="M80 40c-26-18-49 3-45 37 5 42 31 53 45 42 14 11 41 0 45-42 4-34-20-55-45-37z"
        fill="#F16F61"
      />
      <Path
        d="M80 43c0-18 10-24 18-27"
        stroke="#604A3D"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <Path d="M86 27c12-11 27-6 30 3-11 8-22 8-30-3z" fill="#56AD73" />
      <Circle cx="61" cy="64" r="8" fill="#fff" opacity=".35" />
  </>,
  cat: <>
    <Path
        d="M45 53l8-28 24 18h12l24-18 5 31c13 29-4 65-37 65-36 0-50-38-36-68z"
        fill="#F1B85B"
      />
      <Path d="M61 72h1M100 72h1" stroke="#263C45" strokeWidth="8" strokeLinecap="round" />
      <Path
        d="M72 88l8 5 8-5M80 93v6"
        stroke="#6C5542"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M51 88H25M53 96l-24 7M108 88h27M106 96l25 8"
        stroke="#6C5542"
        strokeWidth="3"
      />
  </>,
  dog: <>
    <Path d="M52 42C63 25 98 27 109 46l-2 48c-10 32-48 32-58 0z" fill="#D89B6B" />
      <Path d="M53 46C32 28 25 56 42 79l13-5M107 46c21-18 28 10 11 33l-13-5" fill="#A96F4A" />
      <Circle cx="66" cy="69" r="5" fill="#263C45" />
      <Circle cx="94" cy="69" r="5" fill="#263C45" />
      <Path d="M70 87q10 10 20 0" fill="#604A3D" />
      <Path d="M80 92v9" stroke="#604A3D" strokeWidth="3" />
  </>,
  book: <>
    <Path d="M28 39q28-10 52 8v70q-25-18-52-7z" fill="#58A9D4" />
      <Path d="M132 39q-28-10-52 8v70q25-18 52-7z" fill="#75C2E8" />
      <Path d="M80 48v69" stroke="#367FA5" strokeWidth="4" />
      <Path
        d="M42 57h25M42 69h25M94 57h25M94 69h25"
        stroke="#fff"
        strokeWidth="4"
        opacity=".7"
      />
  </>,
  sofa: <>
    <Path d="M32 104h10l-3 17h-7zm86 0h10v17h-7z" fill="#976245" />
    <Rect x={25} y={38} width={110} height={60} rx={17} fill="#197971" />
    {[29, 81].map(x => <G key={x}>
      <Rect x={x} y={37} width={50} height={49} rx={13} fill="#47C3B2" />
      <Rect x={x + 5} y={41} width={39} height={4} rx={2} fill="#86DBCA" />
      <Circle cx={x + 25} cy={60} r={3} fill="#25978D" />
    </G>)}
    <Rect x={20} y={83} width={120} height={28} rx={10} fill="#197971" />
    <Rect x={30} y={78} width={100} height={18} rx={8} fill="#78D8C3" />
    <Rect x={37} y={56} width={26} height={26} rx={6} fill="#FFCB62" transform="rotate(-14 50 69)" />
    {[14, 124].map(x => <Rect key={x} x={x} y={69} width={22} height={39} rx={10} fill="#31AE9F" />)}
  </>,
  table: <>
    <Path d="M39 58h10v46H39zm72 0h10v46h-10z" fill="#915334" />
    <Path d="M28 64h104v14H28z" fill="#B96B40" />
    <Path d="M27 68h12l-3 51h-9zm94 0h12v51h-9z" fill="#D8874F" />
    <Rect x={17} y={55} width={126} height={14} rx={6} fill="#CC7645" />
    <Path d="M18 55l16-19q2-3 8-3h76q6 0 8 3l16 19q3 6-4 6H22q-7 0-4-6" fill="#F4B66E" />
    <Path d="M36 42h56m-16 9h44" stroke="#FFCF87" strokeWidth={4} strokeLinecap="round" />
  </>,
  chair: <>
    <Path d="M47 28h66v57H47z" fill="#D6A267" />
      <Path d="M40 76h80v27H40z" fill="#E5B77F" />
      <Path
        d="M50 99l-5 25M110 99l5 25"
        stroke="#9B6C43"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <Path d="M56 39h48v34H56z" fill="#F2CF9C" />
  </>,
  door: <>
    <Path d="M43 16h76v108H43z" fill="#B77C52" />
      <Path d="M53 27h56v97H53z" fill="#D09A66" />
      <Rect x="61" y="36" width="40" height="31" rx="3" fill="#E6B985" />
      <Rect x="61" y="76" width="40" height="34" rx="3" fill="#E6B985" />
      <Circle cx="97" cy="73" r="5" fill="#F4C95D" />
  </>,
  flower: <>
    <Path
        d="M80 73v50M80 94c-14-15-27-8-29 2 14 7 23 4 29-2zM80 105c14-15 27-8 29 2-14 7-23 4-29-2z"
        stroke="#4EA66B"
        strokeWidth="7"
        fill="#69BE7E"
      />
      <G fill="#F09AB8">
        <Circle cx="80" cy="50" r="18" />
        <Circle cx="59" cy="56" r="17" />
        <Circle cx="101" cy="56" r="17" />
        <Circle cx="66" cy="37" r="17" />
        <Circle cx="94" cy="37" r="17" />
      </G>
      <Circle cx="80" cy="51" r="15" fill="#F4C95D" />
  </>,
  sun: <>
    <G stroke="#F4C95D" strokeWidth="9" strokeLinecap="round">
        <Path d="M80 12v18M80 110v18M20 70h19M121 70h19M37 27l14 14M109 99l14 14M123 27l-14 14M51 99l-14 14" />
      </G>
      <Circle cx="80" cy="70" r="35" fill="#F4C95D" />
      <Circle cx="67" cy="66" r="4" fill="#8B6A25" />
      <Circle cx="94" cy="66" r="4" fill="#8B6A25" />
      <Path d="M68 82q12 12 24 0" stroke="#8B6A25" strokeWidth="4" fill="none" />
  </>,
  water: <>
    <Path d="M80 14c15 26 39 50 39 76a39 39 0 01-78 0c0-26 24-50 39-76z" fill="#65BFE7" />
      <Path
        d="M56 88c2 18 16 26 28 26"
        stroke="#fff"
        strokeWidth="7"
        opacity=".55"
        fill="none"
        strokeLinecap="round"
      />
  </>,
  star: <>
    <Path d="M80 12l17 35 39 6-28 27 7 39-35-18-35 18 7-39-28-27 39-6z" fill="#F4C95D" />
      <Circle cx="66" cy="65" r="4" fill="#83691F" />
      <Circle cx="94" cy="65" r="4" fill="#83691F" />
      <Path d="M67 80q13 11 26 0" stroke="#83691F" strokeWidth="4" fill="none" />
  </>,
  notice: <>
    <Path d="M20 70q24-43 60-43t60 43q-24 43-60 43T20 70z" fill="#F4A08B" />
    <Circle cx="80" cy="70" r="20" fill="#fff" />
    <Circle cx="80" cy="70" r="9" fill="#263C45" />
  </>,
  picture: <>
    <Rect x="27" y="23" width="106" height="91" rx="12" fill="#F4C95D" />
    <Circle cx="103" cy="49" r="12" fill="#fff" />
    <Path d="M37 101l29-34 19 20 16-17 22 31z" fill="#56AD73" />
  </>,
  place: <>
    <Path d="M80 126s-39-38-39-70a39 39 0 1178 0c0 32-39 70-39 70z" fill="#86C8E8" />
    <Circle cx="80" cy="56" r="14" fill="#fff" />
  </>,
  connect: <>
    <Circle cx="48" cy="70" r="22" fill="#E6B985" />
    <Circle cx="112" cy="70" r="22" fill="#E6B985" />
    <Path d="M62 70h36" stroke="#263C45" strokeWidth="9" strokeLinecap="round" />
  </>,
  imagine: <>
    <Path d="M80 18l10 34 32-17-17 32 34 10-34 10 17 32-32-17-10 34-10-34-32 17 17-32-34-10 34-10-17-32 32 17z" fill="#8BCBBE" />
    <Circle cx="80" cy="77" r="16" fill="#fff" />
  </>,
  explore: <>
    <Circle cx="80" cy="69" r="48" fill="#F2A7C2" />
    <Path d="M80 28v25M80 85v25M39 69h25M96 69h25" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
    <Circle cx="80" cy="69" r="11" fill="#263C45" />
  </>,
  pause: <>
    <Circle cx="80" cy="70" r="52" fill="#F4C95D" />
    <Path d="M66 48v44M94 48v44" stroke="#fff" strokeWidth="12" strokeLinecap="round" />
  </>,
  recall: <>
    <Path d="M43 57a39 39 0 0169-18l12 14M124 34v22h-22" fill="none" stroke="#7EC8EA" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M117 83a39 39 0 01-69 18L36 87M36 106V84h22" fill="none" stroke="#7EC8EA" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
  </>,
  check: <>
    <Circle cx="80" cy="70" r="53" fill="#A8B8E8" />
    <Path d="M51 71l19 19 39-42" fill="none" stroke="#fff" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
  </>,
  repeat: <>
    <Path d="M48 45h57l-13-14M112 95H55l13 14" fill="none" stroke="#F16F61" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M105 45a32 32 0 0110 24M55 95a32 32 0 01-10-24" fill="none" stroke="#F16F61" strokeWidth="11" strokeLinecap="round" />
  </>,
};
const translated: Record<string, string> = {
  沙发: 'sofa', 桌子: 'table', meja: 'table', 茶: 'tea', 杯子: 'cup', teh: 'tea', cawan: 'cup',
  梨: 'pear', 葡萄: 'grape', anggur: 'grape', epal: 'apple', 苹果: 'apple', 猫: 'cat', 狗: 'dog', 书: 'book', 椅子: 'chair', 门: 'door',
  花: 'flower', 太阳: 'sun', 水: 'water', 星星: 'star',
  buku: 'book', bunga: 'flower', matahari: 'sun', air: 'water', bintang: 'star',
};

export function vocabularyArtwork(word: string, language?: string | null) {
  const name = word.trim().toLowerCase();
  const key = language?.startsWith('zh') || language?.startsWith('ms') ? (Object.hasOwn(translated, name) ? translated[name] : name) : name;
  return Object.hasOwn(artwork, key) ? artwork[key] : wordPictureKey(name, language);
}

export function MemoVocabularyArt({ word, language, size }: { word: string; language?: string | null; size: number }) {
  const art = vocabularyArtwork(word, language);
  if (!art) return null;
  if (typeof art === 'string') return <Image accessible={false} source={wordImages[art]()} contentFit="contain"
    recyclingKey={art} cachePolicy="memory-disk" style={{ width: size, height: size * 0.875 }} />;
  return <Svg aria-hidden width={size} height={size * 0.875} viewBox="0 0 160 140">
    <Ellipse cx={80} cy={122} rx={45} ry={8} fill="#263C45" opacity={0.08} />
    {art}
  </Svg>;
}
