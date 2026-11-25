import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, useCameraDevice, useCameraPermission, useMicrophonePermission } from 'react-native-vision-camera';
import ImageCropPicker from 'react-native-image-crop-picker';
import ImageResizer from '@bam.tech/react-native-image-resizer';
import { captureRef } from 'react-native-view-shot';
import Svg, { Circle, Path } from 'react-native-svg';
import Video from 'react-native-video';
import { useDesignScale } from '../../../theme/responsive';
import { typography } from '../../../theme/typography';
import { ChevronLeftIcon } from '../components/TaskIcons';
import { images } from '../../../assets';
import { useT } from '../../../i18n';
import type { NavigationProp, ScreenRouteProp } from '../../../navigation/types';
import { finishEvidenceCamera } from '../evidenceCamera';
import type { UploadedFile } from '../uploads';

const NAVY = '#0b2a66';
const BLUE = '#1E56A0';
const GREEN = '#16a34a';
const ZOOMS = [0.5, 1, 2];

/** Most photos and videos that can be kept in one go. */
const MAX_MEDIA = 6;

type Mode = 'photo' | 'video';

const Icon: React.FC<{ d: string; size?: number; color?: string; fill?: boolean }> = ({
  d,
  size = 22,
  color = '#fff',
  fill,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? color : 'none'} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Path d={d} />
  </Svg>
);

const ICONS = {
  back: 'M15 5l-7 7 7 7',
  flash: 'M13 2L4 14h7l-1 8 9-12h-7z',
  flip: 'M4 8h3l2-3h6l2 3h3v11H4z M12 17a3 3 0 100-6 3 3 0 000 6z',
  gallery: 'M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4 M9 9.5a.5.5 0 100-1 .5.5 0 000 1z',
  video: 'M3 7h12v10H3z M15 11l6-3v8l-6-3',
  crop: 'M6 2v16h16 M2 6h16v16',
  rotate: 'M20 12a8 8 0 11-3-6.2 M20 4v5h-5',
  adjust: 'M4 7h10 M18 7h2 M4 17h2 M10 17h10 M16 5v4 M8 15v4',
  trash: 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 11v6 M14 11v6',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4z M12 17a3 3 0 100-6 3 3 0 000 6z',
  info: 'M12 8v.01 M11 12h1v5h1',
};

const Check: React.FC<{ ok?: boolean; size?: number }> = ({ ok = true, size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={12} cy={12} r={12} fill={ok ? GREEN : '#dc2626'} />
    <Path
      d={ok ? 'M7 12.5l3.2 3.2L17 9' : 'M8 8l8 8 M16 8l-8 8'}
      stroke="#fff"
      strokeWidth={2.4}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const guidelines = [
  'Ensure complete subject is in frame',
  'Take clear and well-lit photos',
  'Avoid blurred or duplicate images',
  'Capture multiple angles (front, side, service activity)',
];

export const EvidenceCameraScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'EvidenceCamera'>>();
  const { params } = useRoute<ScreenRouteProp<'EvidenceCamera'>>();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const { s, fsl: fs } = useDesignScale();

  const camera = useRef<Camera>(null);
  const [position, setPosition] = useState<'back' | 'front'>('back');
  const [flash, setFlash] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [mode, setMode] = useState<Mode>(params.kind === 'video' ? 'video' : 'photo');
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [switching, setSwitching] = useState(false);
  const [captured, setCaptured] = useState<UploadedFile[]>([]);
  const [selected, setSelected] = useState(0);
  const [bodyHeight, setBodyHeight] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const [brightness, setBrightness] = useState(0);
  const [adjustSize, setAdjustSize] = useState({ w: 1, h: 1 });
  const [busy, setBusy] = useState(false);
  const shot = useRef<React.ElementRef<typeof View>>(null);
  const trackWidth = useRef(1);
  const kept = useRef(false);

  const photoPermission = useCameraPermission();
  const micPermission = useMicrophonePermission();
  const device = useCameraDevice(position, {
    physicalDevices: ['ultra-wide-angle-camera', 'wide-angle-camera'],
  });

  useEffect(() => {
    if (!photoPermission.hasPermission) {
      photoPermission.requestPermission();
    }
    if (!micPermission.hasPermission) {
      micPermission.requestPermission();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recording timer: counts up while a video is being recorded.
  useEffect(() => {
    if (!recording) {
      setSeconds(0);
      return;
    }
    const id = setInterval(() => setSeconds(value => value + 1), 1000);
    return () => clearInterval(id);
  }, [recording]);

  // If the screen closes without "Use This Photo", the upload flow still has to finish.
  useEffect(() => () => {
    if (!kept.current) {
      finishEvidenceCamera([]);
    }
  }, []);

  const current = captured[selected] ?? captured[captured.length - 1];

  const zoomValue = useMemo(() => {
    if (!device) {
      return 1;
    }
    const wanted = zoom * device.neutralZoom;
    return Math.min(Math.max(wanted, device.minZoom), device.maxZoom);
  }, [device, zoom]);

  const add = (file: UploadedFile) => {
    setCaptured(list => {
      setSelected(list.length);
      return [...list, file];
    });
  };

  /** White blink over the viewfinder, like a real shutter. */
  const blink = useRef(new Animated.Value(0)).current;
  const playBlink = () => {
    blink.setValue(0.85);
    Animated.timing(blink, { toValue: 0, duration: 260, useNativeDriver: true }).start();
  };

  const limitReached = () => {
    if (captured.length >= MAX_MEDIA) {
      Alert.alert(t('Limit reached'), t('You can capture a maximum of 6 photos / videos.'));
      return true;
    }
    return false;
  };

  const takePhoto = async () => {
    if (limitReached()) {
      return;
    }
    try {
      playBlink();
      const photo = await camera.current?.takePhoto({
        flash: flash && position === 'back' ? 'on' : 'off',
        enableShutterSound: true,
      });
      if (photo) {
        add({
          uri: `file://${photo.path}`,
          name: photo.path.split('/').pop() ?? 'photo.jpg',
          mimeType: 'image/jpeg',
          kind: 'photo',
        });
      }
    } catch (error) {
      Alert.alert(t('Upload failed'), error instanceof Error ? error.message : t('Please try again.'));
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      await camera.current?.stopRecording();
      return;
    }
    if (!camera.current || limitReached()) {
      return;
    }
    setRecording(true);
    camera.current.startRecording({
      flash: flash && position === 'back' ? 'on' : 'off',
      onRecordingFinished: video => {
        setRecording(false);
        add({
          uri: `file://${video.path}`,
          name: video.path.split('/').pop() ?? 'video.mp4',
          mimeType: 'video/mp4',
          kind: 'video',
        });
      },
      onRecordingError: error => {
        setRecording(false);
        Alert.alert(t('Upload failed'), error.message);
      },
    });
  };

  const shutter = () => {
    if (switching) {
      return;
    }
    return mode === 'video' ? toggleRecording() : takePhoto();
  };

  const switchMode = () => {
    if (recording) {
      return;
    }
    setSwitching(true);
    setMode(value => (value === 'photo' ? 'video' : 'photo'));
    // The camera needs a moment to re-open with the other use case.
    setTimeout(() => setSwitching(false), 900);
  };

  const remove = (index: number) => {
    setCaptured(list => list.filter((_, i) => i !== index));
    setSelected(0);
  };

  const useThese = () => {
    kept.current = true;
    finishEvidenceCamera(captured);
    navigation.goBack();
  };

  const photoOnly = () => {
    Alert.alert(t('Photos only'), t('Editing is available for photos only.'));
  };

  /** Swaps the edited file into the list, keeping its place. */
  const replaceCurrent = (uri: string) => {
    if (!current) {
      return;
    }
    const name = uri.split('/').pop() ?? current.name;
    setCaptured(list => list.map(file => (file === current ? { ...file, uri, name } : file)));
  };

  const failed = (error: unknown) => {
    const message = error instanceof Error ? error.message : '';
    // Backing out of the cropper is not an error.
    if (!/cancel/i.test(message)) {
      Alert.alert(t('Upload failed'), message || t('Please try again.'));
    }
  };

  const sizeOf = (uri: string) =>
    new Promise<{ w: number; h: number }>((resolve, reject) =>
      Image.getSize(uri, (w, h) => resolve({ w, h }), reject),
    );

  const crop = async () => {
    if (!current || current.kind !== 'photo') {
      return photoOnly();
    }
    try {
      const result = await ImageCropPicker.openCropper({
        path: current.uri,
        mediaType: 'photo',
        freeStyleCropEnabled: true,
        enableRotationGesture: true,
        compressImageQuality: 0.9,
        cropperToolbarTitle: t('Crop'),
      });
      replaceCurrent(result.path);
    } catch (error) {
      failed(error);
    }
  };

  const rotate = async () => {
    if (!current || current.kind !== 'photo') {
      return photoOnly();
    }
    try {
      setBusy(true);
      const { w, h } = await sizeOf(current.uri);
      const side = Math.max(w, h);
      const result = await ImageResizer.createResizedImage(current.uri, side, side, 'JPEG', 92, 90);
      replaceCurrent(result.uri);
    } catch (error) {
      failed(error);
    } finally {
      setBusy(false);
    }
  };

  const openAdjust = async () => {
    if (!current || current.kind !== 'photo') {
      return photoOnly();
    }
    try {
      const { w, h } = await sizeOf(current.uri);
      setAdjustSize({ w, h });
      setBrightness(0);
      setAdjusting(true);
    } catch (error) {
      failed(error);
    }
  };

  const saveAdjust = async () => {
    if (brightness === 0) {
      setAdjusting(false);
      return;
    }
    try {
      setBusy(true);
      const uri = await captureRef(shot, {
        format: 'jpg',
        quality: 0.92,
        result: 'tmpfile',
        width: adjustSize.w,
        height: adjustSize.h,
      });
      replaceCurrent(uri.startsWith('file://') ? uri : `file://${uri}`);
      setAdjusting(false);
    } catch (error) {
      failed(error);
    } finally {
      setBusy(false);
    }
  };

  const removeCurrent = () => {
    if (current) {
      remove(captured.indexOf(current));
    }
  };

  const onSlide = (x: number, width: number) =>
    setBrightness(Math.round((Math.min(Math.max(x / width, 0), 1) * 2 - 1) * 100) / 100);

  const title = mode === 'video' ? t('Record Video') : t('Take Photo');
  const subtitle = mode === 'video' ? t('Record a short clear video for task update') : t('Capture clear photos for task update');
  const cameraHeight = Math.min(Math.max(bodyHeight * 0.27, 200), s(420));
  return (
    <View style={styles.root} onLayout={event => setBodyHeight(event.nativeEvent.layout.height)}>
      <StatusBar barStyle="dark-content" />

      {/* Same light header as Live Event / Streaming: back arrow, then the title */}
      <View style={{ backgroundColor: '#F4F7FC', paddingTop: insets.top + s(6) }}>
        <View style={styles.headRow}>
          <Pressable
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityRole="button"
            accessibilityLabel={t('Back')}
            style={{ width: s(54), height: s(52), marginLeft: s(8), alignItems: 'center', justifyContent: 'center' }}
          >
            <ChevronLeftIcon size={s(38)} color={BLUE} />
          </Pressable>
          <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.screenTitle, { fontSize: fs(32), flex: 1 }]}>
            {title}
          </Text>
        </View>
        <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.subtitle, { fontSize: fs(19), paddingHorizontal: s(18), paddingBottom: s(8) }]}>
          {subtitle}
        </Text>
      </View>

      <View style={{ height: cameraHeight, backgroundColor: '#0B1220', marginHorizontal: s(14), marginTop: s(6), borderRadius: s(18), overflow: 'hidden' }}>
        {device && photoPermission.hasPermission ? (
          <Camera
            ref={camera}
            style={StyleSheet.absoluteFill}
            device={device}
            isActive
            photo={mode === 'photo'}
            video={mode === 'video'}
            onError={error => Alert.alert(t('Camera error'), error.message)}
            audio={mode === 'video' && micPermission.hasPermission}
            zoom={zoomValue}
          />
        ) : (
          <Text style={styles.noCamera}>
            {photoPermission.hasPermission ? t('The camera is not available on this device.') : t('Permission was denied. Please allow access and try again.')}
          </Text>
        )}

        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#fff', opacity: blink }]} />

        {recording ? (
          <View pointerEvents="none" style={[styles.recPill, { top: s(56), paddingHorizontal: s(12), height: s(34), borderRadius: s(17) }]}>
            <View style={[styles.recDot, { width: s(12), height: s(12), borderRadius: s(6) }]} />
            <Text allowFontScaling={false} style={[styles.recText, { fontSize: fs(19), marginLeft: s(6) }]}>
              {`REC ${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`}
            </Text>
          </View>
        ) : null}

        <Pressable style={[styles.chip, { left: s(10), top: s(10) }]} onPress={() => setFlash(value => !value)}>
          <Icon d={ICONS.flash} size={s(22)} />
          <Text allowFontScaling={false} style={[styles.chipText, { fontSize: fs(18) }]}>{flash ? t('Flash On') : t('Flash Off')}</Text>
        </Pressable>
        <Pressable style={[styles.chip, { right: s(10), top: s(10) }]} onPress={() => setPosition(value => (value === 'back' ? 'front' : 'back'))}>
          <Icon d={ICONS.flip} size={s(22)} />
          <Text allowFontScaling={false} style={[styles.chipText, { fontSize: fs(18) }]}>{t('Flip Camera')}</Text>
        </Pressable>

        <View style={styles.zoomRow}>
          {ZOOMS.map(value => (
            <Pressable key={value} onPress={() => setZoom(value)} style={[styles.zoomItem, { minWidth: s(44), height: s(36), borderRadius: s(18) }, zoom === value && styles.zoomActive]}>
              <Text allowFontScaling={false} style={[styles.zoomText, { fontSize: fs(19) }, zoom === value && { color: '#000' }]}>
                {value === 1 ? '1x' : value}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.controls}>
          {/* Same width as the Photo / Video switch so the shutter stays centred */}
          <View style={styles.side} />
          <Pressable onPress={shutter} style={[styles.shutterRing, { width: s(72), height: s(72), borderRadius: s(36) }]}>
            <View style={[styles.shutter, { width: s(54), height: s(54), borderRadius: s(27) }, mode === 'video' && { backgroundColor: '#dc2626' }, recording && styles.shutterRec]} />
          </Pressable>
          <Pressable style={styles.side} onPress={switchMode}>
            <View style={[styles.sideBtn, { width: s(50), height: s(50), borderRadius: s(25) }]}><Icon d={mode === 'photo' ? ICONS.video : ICONS.camera} size={s(28)} /></View>
            <Text allowFontScaling={false} style={[styles.sideText, { fontSize: fs(18) }]}>{mode === 'photo' ? t('Video') : t('Photo')}</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.sheet}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: s(14), paddingTop: s(4), paddingBottom: s(14) }} showsVerticalScrollIndicator={false}>
          {/* Captured media */}
          <View style={[styles.card, { borderRadius: s(16), padding: s(14), marginTop: s(8) }]}>
            <View style={styles.cardHead}>
              <Text allowFontScaling={false} style={[styles.section, { fontSize: fs(24) }]}>
                {mode === 'video' ? t('Captured Video') : t('Captured Photo')}
              </Text>
              <View style={[styles.countPill, { borderRadius: s(16), paddingHorizontal: s(14), height: s(34) }]}>
                <Text allowFontScaling={false} style={[styles.countText, { fontSize: fs(20) }]}>{captured.length}/{MAX_MEDIA}</Text>
              </View>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: s(10) }}>
              {captured.map((file, index) => (
                <Pressable
                  key={file.uri}
                  onPress={() => setSelected(index)}
                  style={[styles.thumb, { width: s(96), height: s(96), borderRadius: s(14), marginRight: s(10) }, selected === index && styles.thumbSel]}
                >
                  {file.kind === 'video' ? (
                    <View style={[styles.thumbImg, styles.centered, { backgroundColor: '#1f2937' }]}><Icon d={ICONS.video} size={s(34)} /></View>
                  ) : (
                    <Image source={{ uri: file.uri }} style={styles.thumbImg} resizeMethod="scale" />
                  )}
                  <Pressable style={[styles.thumbX, { width: s(30), height: s(30), borderRadius: s(15) }]} hitSlop={8} onPress={() => remove(index)}>
                    <Text style={[styles.thumbXText, { fontSize: fs(24) }]}>×</Text>
                  </Pressable>
                </Pressable>
              ))}
              {captured.length < MAX_MEDIA ? (
              <Pressable style={[styles.addMore, { width: s(132), height: s(96), borderRadius: s(14) }]} onPress={shutter}>
                <View style={[styles.addCircle, { width: s(40), height: s(40), borderRadius: s(20) }]}>
                  <Icon d={ICONS.camera} color={BLUE} size={s(24)} />
                </View>
                <Text allowFontScaling={false} numberOfLines={1} style={[styles.addMoreText, { fontSize: fs(17), marginTop: s(4) }]}>
                  {t('Add More')}
                </Text>
              </Pressable>
              ) : null}
            </ScrollView>
          </View>

          {/* Preview and edit */}
          <View style={[styles.card, { borderRadius: s(16), padding: s(14), marginTop: s(10) }]}>
            <Text allowFontScaling={false} style={[styles.section, { fontSize: fs(24) }]}>{t('Preview & Edit')}</Text>
            <Pressable
              style={[styles.preview, { height: s(230), borderRadius: s(14), marginTop: s(10) }]}
              onPress={() => current && setViewerOpen(true)}
            >
              {current?.kind === 'video' ? (
                <View style={[styles.thumbImg, styles.centered, { backgroundColor: '#1f2937' }]}>
                  <Svg width={s(60)} height={s(60)} viewBox="0 0 24 24">
                    <Circle cx={12} cy={12} r={11} fill="rgba(255,255,255,0.92)" />
                    <Path d="M10 8l6 4-6 4z" fill="#1f2937" />
                  </Svg>
                </View>
              ) : current ? (
                <Image source={{ uri: current.uri }} style={styles.thumbImg} resizeMode="contain" resizeMethod="scale" />
              ) : (
                <View style={[styles.thumbImg, styles.centered]}>
                  <Icon d={ICONS.camera} color="#9DB0D6" size={s(46)} />
                  <Text allowFontScaling={false} style={[styles.emptyText, { fontSize: fs(20), marginTop: s(8) }]}>
                    {t('Your captured media will appear here')}
                  </Text>
                </View>
              )}
            </Pressable>
            <View style={[styles.toolRow, { marginTop: s(10), columnGap: s(8) }]}>
              {[
                { label: 'Crop', icon: ICONS.crop, onPress: crop },
                { label: 'Rotate', icon: ICONS.rotate, onPress: rotate },
                { label: 'Adjust', icon: ICONS.adjust, onPress: openAdjust },
                { label: 'Remove', icon: ICONS.trash, onPress: removeCurrent },
              ].map(tool => (
                <Pressable key={tool.label} style={[styles.tool, { height: s(76), borderRadius: s(14) }]} onPress={tool.onPress}>
                  <Icon d={tool.icon} color={BLUE} size={s(28)} />
                  <Text allowFontScaling={false} numberOfLines={1} style={[styles.toolText, { fontSize: fs(18), marginTop: s(4) }]}>{t(tool.label)}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Guidelines */}
          <View style={[styles.card, { borderRadius: s(16), padding: s(14), marginTop: s(10) }]}>
            <Text allowFontScaling={false} style={[styles.section, { fontSize: fs(24) }]}>{t('Photo Guidelines')}</Text>
            {guidelines.map(line => (
              <View key={line} style={[styles.guideLine, { marginTop: s(10) }]}>
                <Check size={s(26)} />
                <Text allowFontScaling={false} style={[styles.guideText, { fontSize: fs(21), marginLeft: s(12) }]}>{t(line)}</Text>
              </View>
            ))}
            <View style={[styles.examplesRow, { marginTop: s(16), columnGap: s(12) }]}>
              <View style={styles.flex}>
                <Image source={images.homeScene} style={[styles.exImg, { height: s(170), borderRadius: s(14) }]} />
                <View style={[styles.exBadge, { top: s(-8), left: s(-8) }]}><Check size={s(28)} /></View>
                <Text allowFontScaling={false} style={[styles.exText, { fontSize: fs(19), marginTop: s(6), color: GREEN }]}>{t('Good Photo')}</Text>
              </View>
              <View style={styles.flex}>
                <Image source={images.homeScene} style={[styles.exImg, { height: s(170), borderRadius: s(14) }]} blurRadius={6} />
                <View style={[styles.exBadge, { top: s(-8), left: s(-8) }]}><Check ok={false} size={s(28)} /></View>
                <Text allowFontScaling={false} style={[styles.exText, { fontSize: fs(19), marginTop: s(6), color: '#dc2626' }]}>{t('Blurred / Incorrect')}</Text>
              </View>
            </View>
          </View>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, s(10)), paddingTop: s(10), paddingHorizontal: s(14), columnGap: s(10) }]}>
          <Pressable
            style={[styles.retake, { height: s(68), borderRadius: s(16) }]}
            onPress={() => current && remove(captured.indexOf(current))}
          >
            <Icon d={ICONS.rotate} color={BLUE} size={s(28)} />
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.retakeText, { fontSize: fs(22), marginLeft: s(10) }]}>{t('Retake')}</Text>
          </Pressable>
          <Pressable
            style={[styles.use, { height: s(68), borderRadius: s(16) }, captured.length === 0 && { opacity: 0.5 }]}
            disabled={captured.length === 0}
            onPress={useThese}
          >
            <Svg width={s(32)} height={s(32)} viewBox="0 0 24 24"><Path d="M5 12.5l4.5 4.5L19 7" stroke="#fff" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.useText, { fontSize: fs(22), marginLeft: s(10) }]}>
              {mode === 'video' ? t('Use This Video') : t('Use This Photo')}
            </Text>
          </Pressable>
        </View>
      </View>

      <Modal visible={viewerOpen} transparent animationType="fade" onRequestClose={() => setViewerOpen(false)}>
        <View style={styles.viewer}>
          {current?.kind === 'photo' ? (
            <Image source={{ uri: current.uri }} style={styles.viewerImg} resizeMode="contain" />
          ) : current?.kind === 'video' && viewerOpen ? (
            <Video source={{ uri: current.uri }} style={styles.viewerImg} resizeMode="contain" controls />
          ) : null}
          <Pressable style={[styles.viewerClose, { top: insets.top + 12 }]} onPress={() => setViewerOpen(false)} hitSlop={12}>
            <Text style={styles.viewerCloseText}>×</Text>
          </Pressable>
        </View>
      </Modal>

      <Modal visible={adjusting} animationType="slide" onRequestClose={() => setAdjusting(false)}>
        <View style={[styles.viewer, { paddingTop: insets.top + 56 }]}>
          {current ? (
            <View ref={shot} collapsable={false} style={[styles.adjustFrame, { aspectRatio: adjustSize.w / adjustSize.h }]}>
              <Image source={{ uri: current.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
              <View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  { backgroundColor: brightness >= 0 ? '#fff' : '#000', opacity: Math.abs(brightness) * 0.7 },
                ]}
              />
            </View>
          ) : null}
          <Text style={styles.adjustLabel}>{t('Brightness')}: {Math.round(brightness * 100)}</Text>
          <View
            style={styles.track}
            onStartShouldSetResponder={() => true}
            onResponderGrant={event => onSlide(event.nativeEvent.locationX, trackWidth.current)}
            onResponderMove={event => onSlide(event.nativeEvent.locationX, trackWidth.current)}
            onLayout={event => {
              trackWidth.current = event.nativeEvent.layout.width;
            }}
          >
            <View pointerEvents="none" style={styles.trackFill} />
            <View pointerEvents="none" style={[styles.knob, { left: `${((brightness + 1) / 2) * 100}%` }]} />
          </View>
          <View style={[styles.adjustButtons, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            <Pressable style={styles.retake} onPress={() => setAdjusting(false)}>
              <Text style={styles.retakeText}>{t('Cancel')}</Text>
            </Pressable>
            <Pressable style={styles.use} onPress={saveAdjust}>
              <Text style={styles.useText}>{t('Apply')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {busy ? (
        <View style={styles.busy} pointerEvents="auto">
          <ActivityIndicator size="large" color="#fff" />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  viewer: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  viewerImg: { width: '100%', height: '100%' },
  viewerClose: { position: 'absolute', right: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' },
  viewerCloseText: { fontSize: 26, lineHeight: 30, color: '#000', fontWeight: '700' },
  adjustFrame: { width: '92%', maxHeight: '60%', overflow: 'hidden', backgroundColor: '#111' },
  adjustLabel: { color: '#fff', marginTop: 20, fontSize: 15, fontWeight: '600' },
  track: { width: '84%', height: 44, justifyContent: 'center', marginTop: 8 },
  trackFill: { height: 4, borderRadius: 2, backgroundColor: '#64748b' },
  knob: { position: 'absolute', width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff', marginLeft: -13, top: 9 },
  adjustButtons: { flexDirection: 'row', gap: 10, paddingHorizontal: 14, width: '100%', marginTop: 'auto' },
  busy: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' },
  root: { flex: 1, backgroundColor: '#F4F7FC' },
  brandWrapper: { alignItems: 'center', justifyContent: 'center' },
  headerLeft: { position: 'absolute', flexDirection: 'row', alignItems: 'flex-start', zIndex: 10 },
  screenTitle: { fontFamily: typography.fonts.bold, color: NAVY },
  subtitle: { fontFamily: typography.fonts.regular, color: '#3C4F6B', marginTop: 1 },
  noCamera: { color: '#fff', textAlign: 'center', marginTop: 80, paddingHorizontal: 24 },
  chip: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  chipText: { color: '#fff', fontFamily: typography.fonts.semibold },
  zoomRow: { position: 'absolute', bottom: 100, alignSelf: 'center', flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 26, padding: 4 },
  zoomItem: { minWidth: 32, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  zoomActive: { backgroundColor: '#fff' },
  zoomText: { color: '#fff', fontFamily: typography.fonts.bold },
  controls: { position: 'absolute', bottom: 10, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  side: { alignItems: 'center', width: 76 },
  sideBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  sideText: { color: '#fff', marginTop: 3, fontFamily: typography.fonts.medium },
  shutterRing: { borderWidth: 4, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  shutter: { backgroundColor: '#fff' },
  recPill: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)' },
  recDot: { backgroundColor: '#ef4444' },
  recText: { color: '#fff', fontFamily: typography.fonts.bold },
  shutterRec: { width: 30, height: 30, borderRadius: 7 },
  sheet: { flex: 1, backgroundColor: '#F4F7FC', marginTop: 6, overflow: 'hidden' },
  sheetBody: { paddingHorizontal: 14, paddingTop: 2, paddingBottom: 10 },
  section: { fontFamily: typography.fonts.bold, color: NAVY },
  headRow: { flexDirection: 'row', alignItems: 'center' },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  countPill: { backgroundColor: '#E3EBFA', alignItems: 'center', justifyContent: 'center' },
  countText: { fontFamily: typography.fonts.bold, color: BLUE },
  centered: { alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, minWidth: 0 },
  emptyText: { fontFamily: typography.fonts.medium, color: '#7C8FB0', textAlign: 'center', paddingHorizontal: 20 },
  toolRow: { flexDirection: 'row' },
  guideLine: { flexDirection: 'row', alignItems: 'center' },
  examplesRow: { flexDirection: 'row', alignItems: 'flex-start' },
  addCircle: { backgroundColor: '#E3EBFA', alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E1E8F4', shadowColor: '#0B2A5B', shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  capturedRow: { flexDirection: 'row', gap: 10 },
  thumbs: { flexGrow: 1 },
  thumb: { overflow: 'hidden', borderWidth: 2, borderColor: 'transparent' },
  thumbSel: { borderColor: BLUE },
  thumbImg: { width: '100%', height: '100%' },
  thumbX: { position: 'absolute', top: 4, right: 4, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  thumbXText: { fontFamily: typography.fonts.bold, color: '#000', marginTop: -2 },
  addMore: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#9DB0D6', backgroundColor: '#F4F8FE', alignItems: 'center', justifyContent: 'center' },
  addMoreText: { color: BLUE, textAlign: 'center', fontFamily: typography.fonts.semibold, paddingHorizontal: 4 },
  ai: { flex: 1, backgroundColor: '#eaf7ee', borderRadius: 12, padding: 10 },
  aiHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  aiTitle: { fontSize: 12, fontWeight: '800', color: NAVY, flexShrink: 1 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#d4f0dc', borderRadius: 10, paddingHorizontal: 6, paddingVertical: 2 },
  badgeText: { fontSize: 11, color: '#166534', fontWeight: '700' },
  aiRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 5 },
  aiText: { fontSize: 11, color: '#334155', flexShrink: 1 },
  previewRow: { flexDirection: 'row', gap: 6, alignItems: 'stretch' },
  preview: { backgroundColor: '#E8EEF8', overflow: 'hidden' },
  tool: { flex: 1, backgroundColor: '#F1F5FC', borderWidth: 1, borderColor: '#E1E8F4', alignItems: 'center', justifyContent: 'center' },
  toolText: { fontFamily: typography.fonts.semibold, color: NAVY },
  guideRow: { flexDirection: 'row', gap: 10, marginTop: 10, marginBottom: 6 },
  guide: { flex: 1.5, backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 1, borderColor: '#E1E8F4', padding: 12 },
  guideTitle: { fontSize: 15, fontFamily: typography.fonts.bold, color: NAVY, marginBottom: 4 },
  guideText: { flex: 1, fontFamily: typography.fonts.medium, color: '#33445F' },
  examples: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 1, borderColor: '#E1E8F4', padding: 12 },
  exImg: { width: '100%', resizeMode: 'cover' },
  exBadge: { position: 'absolute', top: -6, left: -6 },
  exText: { textAlign: 'center', fontFamily: typography.fonts.semibold },
  footer: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E1E8F4' },
  retake: { flex: 1, backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#1E56A0', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  retakeText: { fontFamily: typography.fonts.bold, color: '#1E56A0' },
  use: { flex: 1.5, backgroundColor: '#1E56A0', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', shadowColor: '#1E56A0', shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 5 },
  useText: { fontFamily: typography.fonts.bold, color: '#fff' },
});
