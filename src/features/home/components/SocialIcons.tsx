import React from 'react';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

export type SocialKey = 'instagram' | 'facebook' | 'youtube' | 'linkedin' | 'whatsapp';

interface SocialIconProps {
  size: number;
}

export const InstagramIcon: React.FC<SocialIconProps> = ({ size }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Defs>
      <LinearGradient id="igGradient" x1="0" y1="1" x2="1" y2="0">
        <Stop offset="0" stopColor="#FEDA75" />
        <Stop offset="0.3" stopColor="#FA7E1E" />
        <Stop offset="0.55" stopColor="#D62976" />
        <Stop offset="0.8" stopColor="#962FBF" />
        <Stop offset="1" stopColor="#4F5BD5" />
      </LinearGradient>
    </Defs>
    <Rect x="1" y="1" width="22" height="22" rx="6" fill="url(#igGradient)" />
    <Rect x="5.2" y="5.2" width="13.6" height="13.6" rx="4" stroke="#FFFFFF" strokeWidth={1.7} />
    <Circle cx="12" cy="12" r="3.2" stroke="#FFFFFF" strokeWidth={1.7} />
    <Circle cx="16.1" cy="7.9" r="1" fill="#FFFFFF" />
  </Svg>
);

export const FacebookIcon: React.FC<SocialIconProps> = ({ size }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="1" y="1" width="22" height="22" rx="6" fill="#1877F2" />
    <Path
      d="M13.2 22v-7.6h2.5l.4-3h-2.9V9.6c0-.9.3-1.4 1.5-1.4h1.5V5.5c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.2H7.8v3h2.5V22z"
      fill="#FFFFFF"
    />
  </Svg>
);

export const YouTubeIcon: React.FC<SocialIconProps> = ({ size }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="1" y="1" width="22" height="22" rx="6" fill="#FF0000" />
    <Rect x="4.5" y="7" width="15" height="10" rx="3" stroke="#FFFFFF" strokeWidth={1.5} />
    <Path d="M10.5 9.8v4.4l3.8-2.2z" fill="#FFFFFF" />
  </Svg>
);

export const LinkedInIcon: React.FC<SocialIconProps> = ({ size }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="1" y="1" width="22" height="22" rx="6" fill="#0A66C2" />
    <Rect x="5.4" y="9.6" width="2.9" height="8.9" fill="#FFFFFF" />
    <Circle cx="6.85" cy="6.6" r="1.7" fill="#FFFFFF" />
    <Path
      d="M10.5 9.6h2.8v1.3c.5-.9 1.6-1.5 3-1.5 2.7 0 3.2 1.8 3.2 4.1v5H16.6v-4.4c0-1-.1-2-1.4-2s-1.8.9-1.8 2v4.4h-2.9z"
      fill="#FFFFFF"
    />
  </Svg>
);

export const WhatsAppIcon: React.FC<SocialIconProps> = ({ size }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="11.5" fill="#25D366" />
    <Path
      d="M12 5.2a6.8 6.8 0 0 0-5.8 10.3L5.2 19l3.6-1A6.8 6.8 0 1 0 12 5.2z"
      stroke="#FFFFFF"
      strokeWidth={1.6}
      strokeLinejoin="round"
    />
    <Path
      d="M9.6 9.2c.2-.4.5-.4.7-.4h.3c.1 0 .3 0 .4.3l.6 1.4c0 .2 0 .3-.1.4l-.4.5c-.1.1-.1.2 0 .4.4.7 1.3 1.6 2.2 2 .2.1.3.1.4 0l.5-.6c.1-.1.3-.2.5-.1l1.3.6c.2.1.3.2.3.3 0 .5-.2 1.2-.9 1.5-.6.3-1.4.4-3-.3-1.5-.6-3-2.2-3.6-3.4-.5-.9-.5-1.7 0-2.3z"
      fill="#FFFFFF"
    />
  </Svg>
);

export const SocialIcon: React.FC<SocialIconProps & { name: SocialKey }> = ({ name, size }) => {
  switch (name) {
    case 'instagram':
      return <InstagramIcon size={size} />;
    case 'facebook':
      return <FacebookIcon size={size} />;
    case 'youtube':
      return <YouTubeIcon size={size} />;
    case 'linkedin':
      return <LinkedInIcon size={size} />;
    case 'whatsapp':
      return <WhatsAppIcon size={size} />;
  }
};
