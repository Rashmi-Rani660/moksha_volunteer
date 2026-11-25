import React, { createContext, ReactNode, useContext, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import Svg, { Path, Polyline, Rect } from 'react-native-svg';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { SheetOption, UploadSheet } from '../components/UploadSheet';
import {
  CameraIcon,
  CheckCircleIcon,
  FileTextIcon,
  ImageIcon,
  PlusCircleIcon,
  TrashIcon,
  VideoIcon,
} from '../components/TaskIcons';
import { EvidenceKind, formatTime } from '../data';
import { pickEvidence, UploadSource } from '../uploads';
import { useVoiceInput } from '../voice';
import type { MediaItem } from './store';
import { MediaPreview } from './MediaPreview';
import { PhoneIcon } from './ProgressIcons';
import { COUNTRY_CODE, dialNumber, sanitizeIndianMobile } from '../../../utils/phone';

export const NAVY = '#082855';
export const TITLE_NAVY = '#0B2A5B';
export const BLUE = '#1E56A0';
export const GREY = '#5B6B84';
export const GREEN = '#1B7F3B';
export const GOLD = '#B8761F';
export const TILE_BLUE = '#EEF4FC';
export const RED = '#D32F2F';

/** Lets a field ask the screen to keep it above the keyboard as it grows. */
export const KeepVisibleContext = createContext<() => void>(() => {});

export const CheckMark: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polyline
      points="4.5 12.5 10 18 19.5 6.5"
      stroke={color}
      strokeWidth={2.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const Card: React.FC<{ children: ReactNode; style?: StyleProp<ViewStyle> }> = ({
  children,
  style,
}) => {
  const { s } = useDesignScale();
  return (
    <View style={[styles.card, { borderRadius: s(12), padding: s(14), marginTop: s(12) }, style]}>
      {children}
    </View>
  );
};

interface CardHeaderProps {
  icon: ReactNode;
  title: string;
  /** Small grey text after the title, e.g. "(Optional)". */
  note?: string;
  subtitle?: string;
  right?: ReactNode;
}

export const CardHeader: React.FC<CardHeaderProps> = ({ icon, title, note, subtitle, right }) => {
  const { s, fsl: fs } = useDesignScale();
  const { t } = useT();
  return (
    <View style={styles.row}>
      {icon}
      <View style={[styles.grow, { marginLeft: s(12) }]}>
        <Text allowFontScaling={false} style={[styles.cardTitle, { fontSize: fs(25), lineHeight: fs(32) }]}>
          {t(title)}
          {note ? <Text style={[styles.cardNote, { fontSize: fs(20) }]}>{` ${t(note)}`}</Text> : null}
        </Text>
        {subtitle ? (
          <Text allowFontScaling={false} style={[styles.cardSub, { fontSize: fs(17), lineHeight: fs(22) }]}>
            {t(subtitle)}
          </Text>
        ) : null}
      </View>
      {right ? <View style={{ marginLeft: s(8) }}>{right}</View> : null}
    </View>
  );
};

interface OutlineButtonProps {
  label: string;
  onPress: () => void;
  icon?: ReactNode;
  color?: string;
  filled?: boolean;
  /** Smaller button (shorter, smaller text). */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const OutlineButton: React.FC<OutlineButtonProps> = ({
  label,
  onPress,
  icon,
  color = BLUE,
  filled,
  compact,
  style,
}) => {
  const { s, fsl: fs } = useDesignScale();
  const { t } = useT();
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      accessibilityRole="button"
      style={[
        styles.outlineButton,
        {
          minHeight: compact ? s(38) : s(46),
          borderRadius: s(8),
          paddingHorizontal: compact ? s(10) : s(14),
          paddingVertical: s(4),
          borderColor: color,
          backgroundColor: filled ? color : '#FFFFFF',
        },
        style,
      ]}
    >
      {icon}
      <Text
        allowFontScaling={false}
        
        style={[
          styles.outlineText,
          { fontSize: compact ? fs(16) : fs(20), marginLeft: icon ? s(6) : 0, color: filled ? '#FFFFFF' : color },
        ]}
      >
        {t(label)}
      </Text>
    </TouchableOpacity>
  );
};

export const PhoneButton: React.FC<{ number: string }> = ({ number }) => {
  const { s } = useDesignScale();
  const { t } = useT();
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() =>
        Linking.openURL(`tel:${dialNumber(number)}`).catch(() =>
          Alert.alert(t('Unable to place the call')),
        )
      }
      accessibilityRole="button"
      accessibilityLabel={`${t('Call')} ${number}`}
      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
      style={[styles.phoneButton, { width: s(46), height: s(46), borderRadius: s(8) }]}
    >
      <PhoneIcon size={s(24)} />
    </TouchableOpacity>
  );
};

export const Checkbox: React.FC<{
  checked: boolean;
  label: string;
  onToggle: () => void;
  color?: string;
}> = ({ checked, label, onToggle, color = BLUE }) => {
  const { s, fsl: fs } = useDesignScale();
  const { t } = useT();
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      style={[styles.row, { paddingVertical: s(7) }]}
    >
      <View
        style={[
          styles.checkbox,
          {
            width: s(28),
            height: s(28),
            borderRadius: s(6),
            borderColor: checked ? color : '#9AA6B8',
            backgroundColor: checked ? color : '#FFFFFF',
          },
        ]}
      >
        {checked ? <CheckMark size={s(20)} color="#FFFFFF" /> : null}
      </View>
      <Text
        allowFontScaling={false}
        style={[styles.checkLabel, { fontSize: fs(20), lineHeight: fs(26), marginLeft: s(12) }]}
      >
        {t(label)}
      </Text>
    </TouchableOpacity>
  );
};

/** Small mic button for the corner of a text box: tap, speak, and the words are typed in. */
export const MicButton: React.FC<{ value: string; onChange: (value: string) => void }> = ({ value, onChange }) => {
  const { s } = useDesignScale();
  const { t } = useT();
  const { listening, toggle } = useVoiceInput(value, onChange);
  const color = listening ? '#FFFFFF' : BLUE;
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={toggle}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      accessibilityRole="button"
      accessibilityState={{ selected: listening }}
      accessibilityLabel={listening ? t('Stop voice typing') : t('Type by voice')}
      style={[
        styles.mic,
        {
          right: s(10),
          bottom: s(10),
          width: s(54),
          height: s(54),
          borderRadius: s(27),
          backgroundColor: listening ? RED : '#EEF4FC',
          borderColor: listening ? RED : '#C9D6EA',
        },
      ]}
    >
      <Svg width={s(32)} height={s(32)} viewBox="0 0 24 24" fill="none">
        <Rect x="9" y="2.5" width="6" height="12" rx="3" stroke={color} strokeWidth={2} fill={listening ? color : 'none'} />
        <Path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7" stroke={color} strokeWidth={2} strokeLinecap="round" />
      </Svg>
    </TouchableOpacity>
  );
};

interface RemarksBoxProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  minHeight?: number;
}

export const RemarksBox: React.FC<RemarksBoxProps> = ({ value, onChange, placeholder, minHeight = 140 }) => {
  const { s, fsl: fs } = useDesignScale();
  const { t } = useT();
  const keepVisible = useContext(KeepVisibleContext);
  return (
    <View style={{ marginTop: s(10) }}>
      <View>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={t(placeholder)}
        placeholderTextColor="#4A607A"
        multiline
        // The box grows with the text and the page scrolls, instead of the box scrolling inside itself.
        scrollEnabled={false}
        onContentSizeChange={keepVisible}
        maxLength={500}
        accessibilityLabel={t(placeholder)}
        style={[
          styles.remarksInput,
          {
            minHeight: s(minHeight),
            borderRadius: s(8),
            paddingLeft: s(14),
            paddingRight: s(74),
            paddingVertical: s(10),
            fontSize: fs(20),
          },
        ]}
      />
      <MicButton value={value} onChange={onChange} />
      </View>
      <Text allowFontScaling={false} style={[styles.counter, { fontSize: fs(16), marginTop: s(4) }]}>
        {value.length}/500
      </Text>
    </View>
  );
};

interface InfoCellProps {
  label: string;
  value: string;
  editing?: boolean;
  onChange?: (value: string) => void;
  /** Colour of the value text. */
  color?: string;
  /** Phone number field: digits only, max 10. */
  phone?: boolean;
}

/** A label with its value; the value becomes a text box while `editing`. */
export const InfoCell: React.FC<InfoCellProps> = ({ label, value, editing, onChange, color = TITLE_NAVY, phone }) => {
  const { s, fsl: fs } = useDesignScale();
  const { t } = useT();
  return (
    <View style={styles.grow}>
      <Text allowFontScaling={false} style={[styles.infoLabel, { fontSize: fs(15.5), lineHeight: fs(20) }]}>
        {t(label)}
      </Text>
      {editing && onChange ? (
        <View style={phone ? styles.row : undefined}>
          {phone ? (
            <Text
              allowFontScaling={false}
              style={[styles.infoValue, { fontSize: fs(18), marginRight: s(6), marginTop: s(2) }]}
            >
              {COUNTRY_CODE}
            </Text>
          ) : null}
          <TextInput
            value={value}
            onChangeText={phone ? (v: string) => onChange(sanitizeIndianMobile(v)) : onChange}
            keyboardType={phone ? 'number-pad' : undefined}
            maxLength={phone ? 10 : undefined}
            placeholder={phone ? '10-digit mobile number' : undefined}
            placeholderTextColor="#9AA6B8"
            accessibilityLabel={t(label)}
            style={[
              styles.infoInput,
              phone && styles.grow,
              { fontSize: fs(18), paddingVertical: s(2), paddingHorizontal: s(8), borderRadius: s(6), marginTop: s(2) },
            ]}
          />
        </View>
      ) : (
        <Text allowFontScaling={false} style={[styles.infoValue, { fontSize: fs(18.5), lineHeight: fs(24), color }]}>
          {value ? (phone ? `${COUNTRY_CODE} ${value}` : value) : '-'}
        </Text>
      )}
    </View>
  );
};

/** Underlined, thin divider used between rows inside a card. */
export const RowDivider: React.FC = () => <View style={styles.divider} />;

const fileMeta = (file: MediaItem) => {
  const ext = (file.name.split('.').pop() ?? '').toUpperCase().slice(0, 4);
  const size = file.size ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : '';
  return [ext, size].filter(Boolean).join(' • ');
};

const isImage = (file: MediaItem) => (file.mimeType ?? '').startsWith('image/');

export const MediaThumb: React.FC<{ item: MediaItem; size: number; radius: number }> = ({
  item,
  size,
  radius,
}) => {
  const { s } = useDesignScale();
  const { t } = useT();
  const [previewing, setPreviewing] = useState(false);
  return (
    <>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => setPreviewing(true)}
        accessibilityRole="button"
        accessibilityLabel={`${t('View')} ${item.name}`}
      >
        {isImage(item) ? (
          <Image
            source={{ uri: item.uri }}
            resizeMode="cover"
            style={{ width: size, height: size, borderRadius: radius }}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <View
            style={{
              width: size,
              height: size,
              borderRadius: radius,
              backgroundColor: '#E3ECF8',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {item.kind === 'video' ? (
              <VideoIcon size={size * 0.5} color={BLUE} />
            ) : item.kind === 'location' ? (
              <ImageIcon size={size * 0.5} color={BLUE} />
            ) : (
              <FileTextIcon size={Math.max(size * 0.5, s(20))} color={BLUE} />
            )}
          </View>
        )}
      </TouchableOpacity>
      {previewing ? <MediaPreview item={item} visible onClose={() => setPreviewing(false)} /> : null}
    </>
  );
};

interface MediaGridProps {
  items: MediaItem[];
  /** Short captions by position, e.g. "At Ghat". */
  labels?: string[];
  /** Two lines on the add tile, e.g. ["Add Photos", "(5 minimum)"]. */
  addLabel: string[];
  onAdd: () => void;
  onRemove: (id: string) => void;
  /** Shows the file type and size under each tile (for documents). */
  documents?: boolean;
  /** Green "Uploaded" tag under each tile. */
  tagged?: boolean;
}

export const MediaGrid: React.FC<MediaGridProps> = ({
  items,
  labels,
  addLabel,
  onAdd,
  onRemove,
  documents,
  tagged,
}) => {
  const { s, fsl: fs, width } = useDesignScale();
  const { t } = useT();
  const cols = width >= 800 ? 5 : width >= 520 ? 4 : 3;
  const gap = s(10);
  // Screen width minus the sheet padding (18 + 18) and the card padding (14 + 14) and borders.
  const available = width - s(36) - s(28) - 2;
  const tileW = Math.floor((available - gap * (cols - 1)) / cols);
  const thumbH = Math.round(tileW * (documents ? 0.85 : 0.8));

  const cells: Array<MediaItem | 'add'> = [...items, 'add'];

  return (
    <View style={[styles.grid, { marginTop: s(10) }]}>
      {cells.map((cell, index) => {
        const lastInRow = index % cols === cols - 1;
        const wrapStyle = { width: tileW, marginRight: lastInRow ? 0 : gap, marginBottom: gap };
        if (cell === 'add') {
          return (
            <TouchableOpacity
              key="add"
              activeOpacity={0.8}
              onPress={onAdd}
              accessibilityRole="button"
              accessibilityLabel={addLabel.join(' ')}
              style={[
                styles.addTile,
                wrapStyle,
                { height: thumbH + s(36), borderRadius: s(10), paddingHorizontal: s(4) },
              ]}
            >
              <PlusCircleIcon size={s(36)} color={BLUE} />
              {addLabel.map((line, i) => (
                <Text
                  key={line}
                  allowFontScaling={false}
                  style={[
                    i === 0 ? styles.addText : styles.addTextSub,
                    { fontSize: fs(i === 0 ? 18 : 16), lineHeight: fs(22), marginTop: i === 0 ? s(6) : 0 },
                  ]}
                >
                  {t(line)}
                </Text>
              ))}
            </TouchableOpacity>
          );
        }
        const caption = labels?.[index] ? t(labels[index]) : documents ? cell.name : `${t('Photo')} ${index + 1}`;
        return (
          <View key={cell.id} style={wrapStyle}>
            <View style={{ height: thumbH, borderRadius: s(8), overflow: 'hidden', backgroundColor: '#EAF0F8' }}>
              <View style={StyleSheet.absoluteFill}>
                <MediaThumb item={cell} size={tileW} radius={0} />
              </View>
              <View style={[styles.thumbBadge, { top: s(5), left: s(5) }]}>
                <CheckCircleIcon size={s(24)} color={BLUE} />
              </View>
              <TouchableOpacity
                onPress={() => onRemove(cell.id)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel={`${t('Remove')} ${caption}`}
                style={[
                  styles.trash,
                  { top: s(5), right: s(5), width: s(42), height: s(42), borderRadius: s(10) },
                ]}
              >
                <TrashIcon size={s(28)} color={NAVY} />
              </TouchableOpacity>
            </View>
            {tagged ? (
              <View style={[styles.tag, { height: s(28), borderRadius: s(6), marginTop: s(4) }]}>
                <CheckCircleIcon size={s(18)} color={GREEN} />
                <Text allowFontScaling={false} style={[styles.tagText, { fontSize: fs(16), marginLeft: s(5) }]}>
                  {t('Uploaded')}
                </Text>
              </View>
            ) : null}
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              ellipsizeMode="middle"
              style={[styles.caption, { fontSize: fs(17), lineHeight: fs(22), marginTop: s(4) }]}
            >
              {caption}
            </Text>
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.captionSub, { fontSize: fs(16), lineHeight: fs(21) }]}>
              {documents ? fileMeta(cell) : formatTime(cell.addedAt)}
            </Text>
          </View>
        );
      })}
    </View>
  );
};

const KIND_LABELS: Record<EvidenceKind, string> = {
  photo: 'Photo',
  video: 'Video',
  document: 'Document',
  location: 'Location',
};

interface PickerRequest {
  key: string;
  kinds: EvidenceKind[];
  replace: boolean;
}

/**
 * Bottom sheet that lets the user pick where an upload comes from (camera or files) and
 * hands the chosen files to `onFiles`.
 */
export const useEvidencePicker = (
  onFiles: (key: string, files: Awaited<ReturnType<typeof pickEvidence>>, replace: boolean) => void,
) => {
  const { s } = useDesignScale();
  const { t } = useT();
  const [request, setRequest] = useState<PickerRequest | null>(null);

  const close = () => setRequest(null);

  const choose = (req: PickerRequest, kind: EvidenceKind, source: UploadSource) => {
    close();
    setTimeout(async () => {
      try {
        const files = await pickEvidence(kind, source);
        if (files.length > 0) {
          onFiles(req.key, files, req.replace);
        }
      } catch (error) {
        Alert.alert(t('Upload failed'), error instanceof Error ? error.message : t('Please try again.'));
      }
    }, 250);
  };

  const options: SheetOption[] = [];
  if (request) {
    const size = s(28);
    request.kinds.forEach(kind => {
      if (kind === 'photo') {
        options.push({
          key: 'photo-camera',
          label: t('Take Photo'),
          icon: <CameraIcon size={size} color={BLUE} />,
          onPress: () => choose(request, 'photo', 'camera'),
        });
      } else if (kind === 'video') {
        options.push({
          key: 'video-camera',
          label: t('Record Video'),
          icon: <VideoIcon size={size} color={BLUE} />,
          onPress: () => choose(request, 'video', 'camera'),
        });
      } else if (kind === 'document') {
        options.push({
          key: 'doc-files',
          label: t('Choose Document'),
          icon: <FileTextIcon size={size} color={BLUE} />,
          onPress: () => choose(request, 'document', 'files'),
        });
      }
    });
  }

  const sheet = (
    <UploadSheet
      visible={request !== null}
      title={request ? t('Add {name}', { name: request.kinds.map(kind => t(KIND_LABELS[kind])).join(' / ') }) : ''}
      subtitle={t('Choose how you want to add it')}
      options={options}
      onClose={close}
    />
  );

  return {
    sheet,
    open: (key: string, kinds: EvidenceKind[], replace = false) => {
      const req = { key, kinds, replace };
      // Documents only: go straight to the file browser, like other apps do.
      if (kinds.length === 1 && kinds[0] === 'document') {
        choose(req, 'document', 'files');
        return;
      }
      setRequest(req);
    },
  };
};

const styles = StyleSheet.create({
  mic: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4EAF3',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  grow: {
    flex: 1,
    minWidth: 0,
  },
  cardTitle: {
    fontFamily: typography.fonts.bold,
    color: TITLE_NAVY,
  },
  cardNote: {
    fontFamily: typography.fonts.regular,
    color: GREY,
  },
  cardSub: {
    fontFamily: typography.fonts.regular,
    color: BLUE,
  },
  outlineButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.4,
  },
  outlineText: {
    fontFamily: typography.fonts.medium,
  },
  phoneButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.4,
    borderColor: BLUE,
    backgroundColor: '#FFFFFF',
  },
  checkbox: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.8,
  },
  checkLabel: {
    flexShrink: 1,
    fontFamily: typography.fonts.regular,
    color: TITLE_NAVY,
  },
  remarksInput: {
    fontFamily: typography.fonts.regular,
    color: NAVY,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D5E0EE',
    textAlignVertical: 'top',
  },
  counter: {
    fontFamily: typography.fonts.regular,
    color: GREY,
    textAlign: 'right',
  },
  infoLabel: {
    fontFamily: typography.fonts.regular,
    color: GREY,
  },
  infoValue: {
    fontFamily: typography.fonts.medium,
  },
  infoInput: {
    fontFamily: typography.fonts.medium,
    color: NAVY,
    borderWidth: 1,
    borderColor: '#B7C6DD',
    backgroundColor: '#FFFFFF',
  },
  divider: {
    height: 1,
    backgroundColor: '#E4EAF3',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  addTile: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.4,
    borderStyle: 'dashed',
    borderColor: '#9FB5D6',
    backgroundColor: '#F6F9FD',
  },
  addText: {
    fontFamily: typography.fonts.medium,
    color: BLUE,
    textAlign: 'center',
  },
  addTextSub: {
    fontFamily: typography.fonts.regular,
    color: BLUE,
    textAlign: 'center',
  },
  thumbBadge: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
  },
  trash: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E3F5E8',
  },
  tagText: {
    fontFamily: typography.fonts.medium,
    color: GREEN,
  },
  caption: {
    fontFamily: typography.fonts.medium,
    color: TITLE_NAVY,
    textAlign: 'center',
  },
  captionSub: {
    fontFamily: typography.fonts.regular,
    color: GREY,
    textAlign: 'center',
  },
});
