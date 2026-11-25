import React, { useContext, useState } from 'react';
import { Alert, Linking, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useDesignScale } from '../../../theme/responsive';
import { typography } from '../../../theme/typography';
import {
  CameraIcon,
  ClockIcon,
  FileTextIcon,
  GroupIcon,
  PinIcon,
  TaskKindIcon,
  TrashIcon,
} from '../components/TaskIcons';
import { EvidenceKind, formatDate, formatTime, Task } from '../data';
import { pickEvidence } from '../uploads';
import {
  BLUE,
  Card,
  CardHeader,
  Checkbox,
  GREEN,
  GREY,
  InfoCell,
  KeepVisibleContext,
  MediaGrid,
  MediaThumb,
  NAVY,
  OutlineButton,
  PhoneButton,
  RED,
  MicButton,
  RemarksBox,
  RowDivider,
  TILE_BLUE,
  TITLE_NAVY,
} from './common';
import {
  BoxIcon,
  GhatIllustration,
  HandshakeIcon,
  InfoIcon,
  MapPreview,
  NavigationIcon,
  PencilIcon,
  StarIcon,
  TempleIcon,
  TruckIcon,
  UploadIcon,
  UserIcon,
  VanIllustration,
} from './ProgressIcons';
import { MIN, RITUAL_CHECKS, TaskProgressApi } from './store';
import { useT } from '../../../i18n';

export interface StepProps {
  task: Task;
  p: TaskProgressApi;
  /** Opens the camera / gallery / files sheet for an upload slot. */
  pick: (key: string, kinds: EvidenceKind[], replace?: boolean) => void;
}

export const STEP_INFO = [
  { title: 'Preparation & Verification', subtitle: 'Confirm documents, body details and initial verification' },
  { title: 'Transportation to Cremation Ghat', subtitle: 'Arrange vehicle and coordinate team for transportation' },
  { title: 'Cremation Process', subtitle: 'Complete rituals as per protocol' },
  { title: 'Record & Evidence Upload', subtitle: 'Upload clear photos, videos and documents as proof of service completion' },
  { title: 'Handover & Close Task', subtitle: 'Complete final formalities, handover items and submit final report' },
];

export const StepBannerIcon: React.FC<{ step: number; size: number }> = ({ step, size }) => {
  switch (step) {
    case 0:
      return <FileTextIcon size={size} color={NAVY} />;
    case 1:
      return <TruckIcon size={size} color={NAVY} />;
    case 2:
      return <TempleIcon size={size} color={NAVY} />;
    case 3:
      return <TaskKindIcon kind="document" size={size} color={NAVY} />;
    default:
      return <HandshakeIcon size={size} color={NAVY} />;
  }
};

const Hint: React.FC<{ children: string }> = ({ children }) => {
  const { fsl: fs } = useDesignScale();
  return (
    <Text allowFontScaling={false} style={[styles.hint, { fontSize: fs(16), lineHeight: fs(22) }]}>
      {children}
    </Text>
  );
};

const GuidelinesLink: React.FC<{ text: string; label?: string }> = ({ text, label = 'Guidelines' }) => {
  const { s, fsl: fs } = useDesignScale();
  const { t } = useT();
  return (
    <TouchableOpacity
      onPress={() => Alert.alert(t('Guidelines'), t(text))}
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      accessibilityRole="button"
      style={styles.row}
    >
      <InfoIcon size={s(22)} />
      <Text allowFontScaling={false} style={[styles.link, { fontSize: fs(16.5), marginLeft: s(5) }]}>
        {t(label)}
      </Text>
    </TouchableOpacity>
  );
};

const PHOTO_GUIDE =
  'Take clear, well-lit photos. Keep the subject in the frame, avoid blur, and capture the place and the time of the work. Uploaded files must be original, not edited.';

/* ----------------------------------------------------------------------------------------- */

const DOC_ROWS = [
  { key: 'doc_identity', label: 'Identity Proof (if available)' },
  { key: 'doc_medical', label: 'Medical / Death Certificate' },
  { key: 'doc_police', label: 'Police NOC (if required)' },
];

export const Step1: React.FC<StepProps> = ({ task, p, pick }) => {
  const { s, fsl: fs, width } = useDesignScale();
  const { t } = useT();
  const narrow = width < 520;
  const [editing, setEditing] = useState(false);

  return (
    <>
      <Card>
        <CardHeader
          icon={<FileTextIcon size={s(34)} color={BLUE} />}
          title="Document Checklist"
          subtitle="Upload and verify required documents"
        />
        <View style={{ marginTop: s(8) }}>
          {DOC_ROWS.map((row, index) => {
            const file = p.media(row.key)[0];
            return (
              <View key={row.key}>
                {index > 0 && <RowDivider />}
                <View style={[styles.row, { paddingVertical: s(10) }]}>
                  <View
                    style={[
                      styles.statusDot,
                      {
                        width: s(28),
                        height: s(28),
                        borderRadius: s(14),
                        backgroundColor: file ? GREEN : '#C4CCD8',
                      },
                    ]}
                  >
                    {file ? <Text style={[styles.dotCheck, { fontSize: fs(16) }]}>{'✓'}</Text> : null}
                  </View>
                  <View style={[styles.grow, { marginLeft: s(10) }]}>
                    <Text allowFontScaling={false} style={[styles.rowTitle, { fontSize: fs(18.5), lineHeight: fs(24) }]}>
                      {t(row.label)}
                    </Text>
                    {file ? (
                      <View style={[styles.row, { marginTop: s(4) }]}>
                        <MediaThumb item={file} size={s(40)} radius={s(6)} />
                        <View style={[styles.grow, { marginLeft: s(8) }]}>
                          <Text allowFontScaling={false} numberOfLines={1} ellipsizeMode="middle" style={[styles.fileName, { fontSize: fs(16.5), lineHeight: fs(22) }]}>
                            {file.name}
                          </Text>
                          <Text allowFontScaling={false} style={[styles.hint, { fontSize: fs(14.5), lineHeight: fs(19) }]}>
                            {t('Uploaded on {date}', { date: `${formatDate(file.addedAt)}, ${formatTime(file.addedAt)}` })}
                          </Text>
                        </View>
                      </View>
                    ) : (
                      <View style={[styles.row, { marginTop: s(2) }]}>
                        <ClockIcon size={s(20)} color={RED} />
                        <Text allowFontScaling={false} style={[styles.notUploaded, { fontSize: fs(17), marginLeft: s(6) }]}>
                          {t('Not Uploaded')}
                        </Text>
                      </View>
                    )}
                  </View>
                  {file ? (
                    <TouchableOpacity
                      onPress={() => pick(row.key, ['document'], true)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityRole="button"
                      accessibilityLabel={`${t('Edit')} ${t(row.label)}`}
                      style={{ padding: s(8) }}
                    >
                      <PencilIcon size={s(30)} />
                    </TouchableOpacity>
                  ) : null}
                  {file ? (
                    <TouchableOpacity
                      onPress={() => p.removeMedia(row.key, file.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityRole="button"
                      accessibilityLabel={`${t('Remove')} ${t(row.label)}`}
                      style={{ padding: s(8) }}
                    >
                      <TrashIcon size={s(34)} />
                    </TouchableOpacity>
                  ) : (
                    <OutlineButton
                      label="Upload"
                      icon={<UploadIcon size={s(22)} />}
                      onPress={() => pick(row.key, ['document'], true)}
                    />
                  )}
                </View>
              </View>
            );
          })}
        </View>
      </Card>

      <Card>
        <CardHeader
          icon={<UserIcon size={s(34)} color={BLUE} />}
          title="Body Details Verification"
          subtitle="Verify and confirm the details of the deceased"
          right={
            <OutlineButton
              label={editing ? 'Done' : 'Edit Details'}
              icon={<PencilIcon size={s(20)} />}
              onPress={() => setEditing(value => !value)}
            />
          }
        />
        <View style={[styles.strip, narrow && styles.stripWrap, { borderRadius: s(10), paddingVertical: s(12), marginTop: s(10) }]}>
          <View style={[styles.cell, narrow ? styles.cellHalf : styles.cellDivider, { paddingHorizontal: s(8) }]}>
            <InfoCell label="Body No. / Case ID" value={task.bodyDetails.bodyId} />
          </View>
          <View style={[styles.cell, narrow ? styles.cellHalf : styles.cellDivider, { paddingHorizontal: s(8) }]}>
            <InfoCell label="Gender" value={p.field('gender')} editing={editing} onChange={v => p.setField('gender', v)} />
          </View>
          <View style={[styles.cell, narrow ? styles.cellHalf : styles.cellDivider, { paddingHorizontal: s(8) }]}>
            <InfoCell label="Approx. Age" value={p.field('approxAge')} editing={editing} onChange={v => p.setField('approxAge', v)} />
          </View>
          <View style={[styles.cell, narrow ? styles.cellHalf : styles.cellDivider, { paddingHorizontal: s(8) }]}>
            <InfoCell label="Handover By" value={p.field('handoverBy')} editing={editing} onChange={v => p.setField('handoverBy', v)} />
          </View>
          <View style={[styles.cell, narrow && styles.cellHalf, { paddingHorizontal: s(8) }]}>
            <InfoCell label="Current Location" value={task.location} />
          </View>
        </View>
      </Card>

      <Card>
        <CardHeader
          icon={<CameraIcon size={s(34)} color={BLUE} />}
          title="Create Media"
          note="(Required)"
          subtitle={t('Capture minimum {n} photos or record video', { n: MIN.initial })}
        />
        <MediaGrid
          items={p.media('initial')}
          addLabel={['Add Photos / Video', t('({n} minimum)', { n: MIN.initial })]}
          onAdd={() => pick('initial', ['photo', 'video'])}
          onRemove={id => p.removeMedia('initial', id)}
        />
      </Card>

      <RemarksCard
        title="Additional Information"
        subtitle="Add remarks if any (optional)"
        value={p.field('remarks1')}
        onChange={v => p.setField('remarks1', v)}
        placeholder="Enter remarks here..."
      />
    </>
  );
};

/* ----------------------------------------------------------------------------------------- */

export const Step2: React.FC<StepProps> = ({ task, p, pick }) => {
  const { s, fsl: fs, width } = useDesignScale();
  const { t } = useT();
  const wide = width >= 700;
  const colStyle = wide ? { flex: 1 } : undefined;
  const [editing, setEditing] = useState(() => !p.field('vehicleNo'));

  const openMaps = () => {
    const destination = [p.field('ghatName'), task.location].filter(Boolean).join(', ');
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`;
    Linking.openURL(url).catch(() =>
      Alert.alert(t('No maps app found')),
    );
  };

  // The volunteer's real position: captured from GPS and saved on the task, never typed in.
  const fixes = p.media('location');
  const lastFix = fixes[fixes.length - 1];
  const captureFix = async () => {
    try {
      const files = await pickEvidence('location', 'location');
      if (files.length > 0) p.addMedia('location', files);
    } catch (error) {
      Alert.alert(t('Upload failed'), error instanceof Error ? error.message : t('Please try again.'));
    }
  };

  return (
    <>
      <View style={wide ? styles.twoCol : undefined}>
        <View style={colStyle}>
          <Card>
            <CardHeader
              icon={<TruckIcon size={s(34)} color={BLUE} />}
              title="Vehicle Details"
              right={
                <OutlineButton
                  label={editing ? 'Done' : 'Edit'}
                  icon={<PencilIcon size={s(20)} />}
                  onPress={() => setEditing(value => !value)}
                />
              }
            />
            <View style={[styles.row, { marginTop: s(10), alignItems: 'flex-start' }]}>
              <View style={{ borderRadius: s(8), overflow: 'hidden' }}>
                <VanIllustration width={s(150)} height={s(100)} />
              </View>
              <View style={[styles.grow, { marginLeft: s(12) }]}>
                <View style={styles.row}>
                  <InfoCell label="Vehicle No." value={p.field('vehicleNo')} editing={editing} onChange={v => p.setField('vehicleNo', v)} />
                  <PhoneButton number={p.field('driverContact')} />
                </View>
                <RowDivider />
                <InfoCell label="Vehicle Type" value={p.field('vehicleType')} editing={editing} onChange={v => p.setField('vehicleType', v)} />
                <RowDivider />
                <InfoCell label="Driver Name" value={p.field('driverName')} editing={editing} onChange={v => p.setField('driverName', v)} />
                <RowDivider />
                <InfoCell label="Contact No." value={p.field('driverContact')} editing={editing} onChange={v => p.setField('driverContact', v)} phone />
              </View>
            </View>
          </Card>

        </View>

        <View style={[colStyle, wide && { marginLeft: s(12) }]}>
          <Card style={wide ? { flex: 1 } : undefined}>
            <CardHeader
              icon={<PinIcon size={s(34)} color={BLUE} />}
              title="Live Location"
              right={
                <TouchableOpacity onPress={openMaps} accessibilityRole="button" style={styles.row} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <PinIcon size={s(22)} color={BLUE} />
                  <Text allowFontScaling={false} style={[styles.link, { fontSize: fs(16.5), marginLeft: s(4) }]}>
                    {t('View Live')}
                  </Text>
                </TouchableOpacity>
              }
            />
            <View style={{ marginTop: s(10), borderRadius: s(8), overflow: 'hidden' }}>
              <MapPreview height={s(190)} />
            </View>
            <View style={[styles.row, { marginTop: s(10) }]}>
              <View style={[styles.liveDot, { width: s(12), height: s(12), borderRadius: s(6) }]} />
              <View style={[styles.grow, { marginLeft: s(8) }]}>
                <Text allowFontScaling={false} style={[styles.hint, { fontSize: fs(15.5), lineHeight: fs(20) }]}>
                  {t('Current Location')}
                </Text>
                <Text allowFontScaling={false} style={[styles.rowTitle, { fontSize: fs(18), lineHeight: fs(23) }]}>
                  {lastFix ? lastFix.name : t('Not captured yet')}
                </Text>
              </View>
              <View style={styles.vDivider} />
              <View style={[styles.grow, { paddingLeft: s(10) }]}>
                <Text allowFontScaling={false} style={[styles.hint, { fontSize: fs(15.5), lineHeight: fs(20) }]}>
                  {t('Locations saved')}
                </Text>
                <Text allowFontScaling={false} style={[styles.rowTitle, { fontSize: fs(18), lineHeight: fs(23) }]}>
                  {fixes.length}
                </Text>
              </View>
            </View>
            <View style={[styles.row, { marginTop: s(12), columnGap: s(8) }]}>
              <OutlineButton
                compact
                filled
                label="Capture Current Location"
                icon={<PinIcon size={s(18)} color="#FFFFFF" />}
                onPress={captureFix}
                style={{ flex: 1 }}
              />
              <OutlineButton
                compact
                filled
                color={TITLE_NAVY}
                label="Open in Maps"
                icon={<NavigationIcon size={s(18)} color="#FFFFFF" />}
                onPress={openMaps}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </View>

      <Card>
        <CardHeader
          icon={<CameraIcon size={s(34)} color={BLUE} />}
          title="Transportation Evidence"
          subtitle="Upload photos during pickup and transportation"
          right={<GuidelinesLink text={PHOTO_GUIDE} />}
        />
        <MediaGrid
          items={p.media('transport')}
          labels={['Body Pickup', 'Loading in Vehicle', 'Inside Vehicle', 'On the way']}
          addLabel={['Add Photos', 'or Video']}
          onAdd={() => pick('transport', ['photo', 'video'])}
          onRemove={id => p.removeMedia('transport', id)}
        />
        <Hint>{t('Minimum {n} photos needed to complete this step.', { n: MIN.transport })}</Hint>
      </Card>

      <RemarksCard
        title="Remarks"
        note="(Optional)"
        value={p.field('remarks2')}
        onChange={v => p.setField('remarks2', v)}
        placeholder="Enter remarks about transportation..."
      />
    </>
  );
};

/* ----------------------------------------------------------------------------------------- */

export const Step3: React.FC<StepProps> = ({ task, p }) => {
  const { s, width } = useDesignScale();
  const wide = width >= 700;
  const [editing, setEditing] = useState(false);
  const [editingGhat, setEditingGhat] = useState(() => !p.field('ghatName'));
  const colStyle = wide ? { flex: 1 } : undefined;

  return (
    <>
      <View style={wide ? styles.twoCol : undefined}>
        <View style={colStyle}>
          <Card>
            <CardHeader
              icon={<PinIcon size={s(34)} color={BLUE} />}
              title="Cremation Ghat Details"
              right={
                <OutlineButton
                  label={editingGhat ? 'Done' : 'Edit'}
                  icon={<PencilIcon size={s(20)} />}
                  onPress={() => setEditingGhat(value => !value)}
                />
              }
            />
            <View style={[styles.row, { marginTop: s(10), alignItems: 'flex-start' }]}>
              <View style={{ borderRadius: s(8), overflow: 'hidden' }}>
                <GhatIllustration width={s(140)} height={s(100)} />
              </View>
              <View style={[styles.grow, { marginLeft: s(12) }]}>
                <View style={styles.row}>
                  <InfoCell label="Ghat Name" value={p.field('ghatName')} editing={editingGhat} onChange={v => p.setField('ghatName', v)} />
                  <PhoneButton number={p.field('ghatContact')} />
                </View>
                <RowDivider />
                <InfoCell label="Location" value={p.field('ghatLocation') || task.location} editing={editingGhat} onChange={v => p.setField('ghatLocation', v)} />
                <RowDivider />
                <InfoCell label="Ghat Authority Contact" value={p.field('ghatContact')} editing={editingGhat} onChange={v => p.setField('ghatContact', v)} phone />
              </View>
            </View>
          </Card>
        </View>

        <View style={[colStyle, wide && { marginLeft: s(12) }]}>
          <Card>
            <CardHeader
              icon={<TempleIcon size={s(34)} color={BLUE} />}
              title="Ritual & Ceremony Details"
              right={
                <OutlineButton
                  label={editing ? 'Done' : 'Edit'}
                  icon={<PencilIcon size={s(20)} />}
                  onPress={() => setEditing(value => !value)}
                />
              }
            />
            <View style={{ marginTop: s(6) }}>
              <View style={[styles.row, { paddingVertical: s(6) }]}>
                <InfoCell label="Pandit / Purohit" value={p.field('pandit')} editing={editing} onChange={v => p.setField('pandit', v)} />
                <PhoneButton number={p.field('familyContact')} />
              </View>
              <RowDivider />
              <View style={{ paddingVertical: s(6) }}>
                <InfoCell label="Ritual Type" value={p.field('ritualType')} editing={editing} onChange={v => p.setField('ritualType', v)} />
              </View>
              <RowDivider />
              <View style={[styles.row, { paddingVertical: s(6) }]}>
                <InfoCell label="Family Representative" value={p.field('familyRep')} editing={editing} onChange={v => p.setField('familyRep', v)} />
                <PhoneButton number={p.field('familyContact')} />
              </View>
              <RowDivider />
              <View style={{ paddingVertical: s(6) }}>
                <InfoCell label="Time of Cremation" value={p.field('cremationTime')} editing={editing} onChange={v => p.setField('cremationTime', v)} />
              </View>
            </View>
          </Card>
        </View>
      </View>

      <Card>
        <CardHeader icon={<TaskKindIcon kind="checklist" size={s(34)} color={BLUE} />} title="Ritual Checklist" />
        <View style={[styles.checkGrid, { marginTop: s(6) }]}>
          {RITUAL_CHECKS.map(item => (
            <View key={item.key} style={width >= 560 ? styles.checkHalf : undefined}>
              <Checkbox checked={p.checked(item.key)} label={item.label} onToggle={() => p.toggle(item.key)} />
            </View>
          ))}
        </View>
      </Card>

      <RemarksCard
        title="Remarks"
        note="(Optional)"
        value={p.field('remarks3')}
        onChange={v => p.setField('remarks3', v)}
        placeholder="Enter remarks about cremation process..."
      />
    </>
  );
};

/* ----------------------------------------------------------------------------------------- */

export const Step4: React.FC<StepProps> = ({ p, pick }) => {
  const { s, fsl: fs } = useDesignScale();
  const { t } = useT();

  return (
    <>
      <Card>
        <CardHeader
          icon={<CameraIcon size={s(34)} color={BLUE} />}
          title="Photo & Video Evidence"
          subtitle="Upload clear and original photos / videos"
          right={<GuidelinesLink text={PHOTO_GUIDE} label="How to Capture?" />}
        />
        <MediaGrid
          items={p.media('evidence')}
          labels={['Ghat Entry', 'Body at Ghat', 'Rituals Performed', 'Cremation Process', 'After Cremation']}
          addLabel={['Add Photo', '/ Video']}
          onAdd={() => pick('evidence', ['photo', 'video'])}
          onRemove={id => p.removeMedia('evidence', id)}
          tagged
        />
        <Hint>{t('Minimum {n} photos or videos needed.', { n: MIN.evidence })}</Hint>
      </Card>

      <Card>
        <CardHeader
          icon={<FileTextIcon size={s(34)} color={BLUE} />}
          title="Document Upload"
          subtitle="Upload relevant documents"
          right={<GuidelinesLink text="Upload receipts, certificates and any official papers as PDF or clear photos." />}
        />
        <MediaGrid
          items={p.media('docs')}
          addLabel={['Upload', 'Document']}
          onAdd={() => pick('docs', ['document'])}
          onRemove={id => p.removeMedia('docs', id)}
          documents
          tagged
        />
        <Hint>{t('Minimum {n} document needed (receipts, certificates, ...).', { n: MIN.docs })}</Hint>
      </Card>

      <Card>
        <CardHeader
          icon={<FileTextIcon size={s(34)} color={BLUE} />}
          title="Additional Evidence"
          note="(Optional)"
          subtitle="Any other supporting files (audio, additional photos, etc.)"
        />
        {p.media('extra').length > 0 ? (
          <MediaGrid
            items={p.media('extra')}
            addLabel={['Upload', 'File']}
            onAdd={() => pick('extra', ['document', 'photo', 'video'])}
            onRemove={id => p.removeMedia('extra', id)}
            documents
          />
        ) : (
          <View style={{ marginTop: s(10) }}>
            <DashedButton label="Upload File" onPress={() => pick('extra', ['document', 'photo', 'video'])} />
            <Text allowFontScaling={false} style={[styles.hint, { fontSize: fs(15), lineHeight: fs(20), marginTop: s(6) }]}>
              Allowed formats: JPG, PNG, PDF, MP4 (Max 25 MB each)
            </Text>
          </View>
        )}
      </Card>

      <RemarksCard
        title="Remarks"
        value={p.field('remarks4')}
        onChange={v => p.setField('remarks4', v)}
        placeholder="Enter remarks here..."
      />
    </>
  );
};

/* ----------------------------------------------------------------------------------------- */

const HANDOVER_ITEMS = [
  { key: 'itemAsthi', label: 'Asthi (Ashes)' },
  { key: 'itemRitual', label: 'Remaining Ritual Items' },
  { key: 'itemDocs', label: 'Documents (if any)' },
];

export const Step5: React.FC<StepProps> = ({ p, pick }) => {
  const { s, fsl: fs, width } = useDesignScale();
  const { t } = useT();
  const keepVisible = useContext(KeepVisibleContext);
  const narrow = width < 520;
  const [editing, setEditing] = useState(() => !p.field('handoverTo'));
  const rating = p.state?.rating ?? 0;

  return (
    <>
      <Card>
        <CardHeader
          icon={<GroupIcon size={s(34)} color={BLUE} />}
          title="Handover to Family / Representative"
          right={
                <OutlineButton
                  label={editing ? 'Done' : 'Edit'}
                  icon={<PencilIcon size={s(20)} />}
                  onPress={() => setEditing(value => !value)}
                />
              }
        />
        <View style={[styles.strip, narrow && styles.stripWrap, { borderRadius: s(10), paddingVertical: s(12), marginTop: s(10) }]}>
          <View style={[styles.cell, narrow ? styles.cellHalf : styles.cellDivider, { paddingHorizontal: s(8) }]}>
            <InfoCell label="Handover To" value={p.field('handoverTo')} editing={editing} onChange={v => p.setField('handoverTo', v)} />
          </View>
          <View style={[styles.cell, narrow ? styles.cellHalf : styles.cellDivider, { paddingHorizontal: s(8) }]}>
            <InfoCell label="Relation" value={p.field('relation')} editing={editing} onChange={v => p.setField('relation', v)} />
          </View>
          <View style={[styles.cell, narrow ? styles.cellHalf : styles.cellDivider, { paddingHorizontal: s(8) }]}>
            <InfoCell label="Contact No." value={p.field('handoverContact')} editing={editing} onChange={v => p.setField('handoverContact', v)} phone />
          </View>
          <View style={[styles.cell, narrow && styles.cellHalf, { paddingHorizontal: s(8) }]}>
            <InfoCell label="Handover Time" value={`${formatDate(Date.now())}, ${formatTime(Date.now())}`} />
          </View>
        </View>
        <View style={{ alignItems: 'flex-end', marginTop: s(8) }}>
          <PhoneButton number={p.field('handoverContact')} />
        </View>
      </Card>

      <Card>
        <CardHeader icon={<BoxIcon size={s(34)} />} title="Items Handed Over" />
        <View style={{ marginTop: s(6) }}>
          {HANDOVER_ITEMS.map(item => (
            <Checkbox key={item.key} checked={p.checked(item.key)} label={item.label} color="#D9730D" onToggle={() => p.toggle(item.key)} />
          ))}
          <RowDivider />
          <Checkbox checked={p.checked('itemNone')} label="None (As per family request)" color="#D9730D" onToggle={() => p.toggle('itemNone')} />
          <Text allowFontScaling={false} style={[styles.hint, { fontSize: fs(18), lineHeight: fs(24), marginTop: s(8) }]}>
            {t('Other Items (if any)')}
          </Text>
          <TextInput
            value={p.field('otherItems')}
            onChangeText={v => p.setField('otherItems', v)}
            placeholder={t('Enter other items...')}
            placeholderTextColor="#4A607A"
            multiline
            // Grows with the text and the page scrolls, like the remarks boxes.
            scrollEnabled={false}
            onContentSizeChange={keepVisible}
            accessibilityLabel={t('Other items')}
            style={[styles.input, { minHeight: s(96), borderRadius: s(8), paddingHorizontal: s(14), paddingVertical: s(10), fontSize: fs(20), marginTop: s(6), textAlignVertical: 'top' }]}
          />
        </View>
      </Card>

      <Card>
        <CardHeader
          icon={<CameraIcon size={s(34)} color={BLUE} />}
          title="Handover Photos"
          note="(Required)"
          subtitle={t('Upload clear photos of handover to family (minimum {n} photos)', { n: MIN.handover })}
          right={<GuidelinesLink text={PHOTO_GUIDE} />}
        />
        <MediaGrid
          items={p.media('handover')}
          labels={['Asthi Handover', 'Item Handover', 'Family Interaction', 'Receipt (if any)']}
          addLabel={['Add Photos']}
          onAdd={() => pick('handover', ['photo'])}
          onRemove={id => p.removeMedia('handover', id)}
        />
      </Card>

      <Card>
        <CardHeader
          icon={<TaskKindIcon kind="meeting" size={s(34)} color={BLUE} />}
          title="Family Feedback"
          note="(Optional)"
          subtitle="Take a short feedback from family about the service"
        />
        <View style={{ marginTop: s(8) }}>
          <Text allowFontScaling={false} style={[styles.hint, { fontSize: fs(16) }]}>
            {t('Rating')}
          </Text>
          <View style={styles.row}>
            {[1, 2, 3, 4, 5].map(value => (
              <TouchableOpacity
                key={value}
                onPress={() => p.setRating(rating === value ? 0 : value)}
                hitSlop={{ top: 6, bottom: 6, left: 3, right: 3 }}
                accessibilityRole="button"
                accessibilityLabel={`${value} ${t(value === 1 ? 'star' : 'stars')}`}
              >
                <StarIcon size={s(40)} filled={value <= rating} color={value <= rating ? '#F5A623' : '#C4CCD8'} />
              </TouchableOpacity>
            ))}
            <Text allowFontScaling={false} style={[styles.rowTitle, { fontSize: fs(19), marginLeft: s(10) }]}>
              {rating.toFixed(1)}
            </Text>
          </View>
          <Text allowFontScaling={false} style={[styles.hint, { fontSize: fs(16), marginTop: s(8) }]}>
            {t('Short Feedback')}
          </Text>
          <View>
          <TextInput
            value={p.field('feedback')}
            onChangeText={v => p.setField('feedback', v)}
            placeholder={t('Very good support and well organized service. Thank you.')}
            placeholderTextColor="#4A607A"
            multiline
            scrollEnabled={false}
            onContentSizeChange={keepVisible}
            accessibilityLabel={t('Short feedback')}
            style={[styles.input, { minHeight: s(120), borderRadius: s(8), paddingLeft: s(12), paddingRight: s(74), paddingVertical: s(10), fontSize: fs(18), marginTop: s(4), textAlignVertical: 'top' }]}
          />
          <MicButton value={p.field('feedback')} onChange={v => p.setField('feedback', v)} />
          </View>
        </View>
      </Card>

      <RemarksCard
        title="Final Remarks"
        value={p.field('remarks5')}
        onChange={v => p.setField('remarks5', v)}
        placeholder="Enter final remarks about the task..."
      />
    </>
  );
};

/* ----------------------------------------------------------------------------------------- */

interface RemarksCardProps {
  title: string;
  note?: string;
  subtitle?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}

const RemarksCard: React.FC<RemarksCardProps> = ({ title, note, subtitle, value, onChange, placeholder }) => {
  const { s } = useDesignScale();
  return (
    <Card>
      <CardHeader icon={<FileTextIcon size={s(34)} color={BLUE} />} title={title} note={note} subtitle={subtitle} />
      <RemarksBox value={value} onChange={onChange} placeholder={placeholder} />
    </Card>
  );
};

const DashedButton: React.FC<{ label: string; onPress: () => void }> = ({ label, onPress }) => {
  const { s, fsl: fs } = useDesignScale();
  const { t } = useT();
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      accessibilityRole="button"
      style={[styles.dashed, { height: s(52), borderRadius: s(8), paddingHorizontal: s(18) }]}
    >
      <UploadIcon size={s(24)} />
      <Text allowFontScaling={false} style={[styles.dashedText, { fontSize: fs(18), marginLeft: s(10) }]}>
        {t(label)}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1, minWidth: 0 },
  twoCol: { flexDirection: 'row', alignItems: 'stretch' },
  hint: { fontFamily: typography.fonts.regular, color: GREY },
  link: { fontFamily: typography.fonts.medium, color: BLUE, textDecorationLine: 'underline' },
  rowTitle: { fontFamily: typography.fonts.medium, color: TITLE_NAVY },
  fileName: { fontFamily: typography.fonts.medium, color: TITLE_NAVY },
  notUploaded: { fontFamily: typography.fonts.medium, color: RED },
  statusDot: { alignItems: 'center', justifyContent: 'center' },
  dotCheck: { color: '#FFFFFF', fontFamily: typography.fonts.bold },
  strip: { flexDirection: 'row', backgroundColor: TILE_BLUE },
  stripWrap: { flexWrap: 'wrap' },
  cellHalf: { flex: 0, flexBasis: '50%', width: '50%', paddingVertical: 6 },
  cell: { flex: 1, minWidth: 0, justifyContent: 'center' },
  cellDivider: { borderRightWidth: 1, borderRightColor: '#D5E0EE' },
  avatar: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#5B7FB5' },
  liveDot: { backgroundColor: '#2DB36A' },
  vDivider: { alignSelf: 'stretch', width: 1, backgroundColor: '#E4EAF3' },
  checkGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  checkHalf: { width: '50%', paddingRight: 16 },
  input: {
    fontFamily: typography.fonts.regular,
    color: NAVY,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D5E0EE',
  },
  dashed: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderWidth: 1.4,
    borderStyle: 'dashed',
    borderColor: '#9FB5D6',
    backgroundColor: '#F6F9FD',
  },
  dashedText: { fontFamily: typography.fonts.medium, color: BLUE },
});
