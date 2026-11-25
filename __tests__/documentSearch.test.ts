import { matchesFileSearch, SearchableFile } from '../src/features/family/documentSearch';

const at = (iso: string) => new Date(iso).getTime();

const nocNov: SearchableFile = {
  name: 'police_letter.pdf',
  kind: 'document',
  at: at('2026-11-23T10:30:00'),
  docNo: 'NOC/26-27/11/001',
  docKind: 'police_noc',
  docLabel: 'Police NOC',
};
const dlNov: SearchableFile = {
  name: 'IMG_204.jpg',
  kind: 'document',
  at: at('2026-11-05T09:00:00'),
  docNo: 'DL/26-27/11/003',
  docKind: 'driving_license',
  docLabel: 'Driving Licence',
};
const nocDec: SearchableFile = { ...nocNov, at: at('2026-12-02T09:00:00'), docNo: 'NOC/26-27/12/001' };
const oldFile: SearchableFile = { name: 'scan.pdf', kind: 'document', at: at('2026-10-14T09:00:00') }; // stored before IDs
const photo: SearchableFile = { name: 'ghat.jpg', kind: 'photo', at: at('2026-11-23T11:00:00'), docNo: 'PHOTO/26-27/11/004', docKind: 'photo', docLabel: 'Photo' };

const find = (query: string, files: SearchableFile[] = [nocNov, dlNov, nocDec, oldFile, photo]) =>
  files.filter(f => matchesFileSearch(f, query));

describe('Documents search', () => {
  it('shows everything for an empty box', () => {
    expect(find('')).toHaveLength(5);
    expect(find('   ')).toHaveLength(5);
  });

  it('finds by document type, however it is spelled', () => {
    expect(find('police noc')).toEqual([nocNov, nocDec]);
    expect(find('NOC')).toEqual([nocNov, nocDec]);
    expect(find('driving license')).toEqual([dlNov]);
    expect(find('driving licence')).toEqual([dlNov]);
    expect(find('dl')).toContain(dlNov);
  });

  it('finds by document ID, whole or in part, in capitals or small letters', () => {
    expect(find('NOC/26-27/11/001')).toEqual([nocNov]);
    expect(find('noc/26-27/11/001')).toEqual([nocNov]);
    expect(find('noc/26-27/11')).toEqual([nocNov]);
    expect(find('26-27/12')).toEqual([nocDec]);
    expect(find('dl/26-27/11/003')).toEqual([dlNov]);
  });

  it('finds by month (name or number), year and exact date', () => {
    expect(find('nov')).toEqual([nocNov, dlNov, photo]);
    expect(find('november')).toEqual([nocNov, dlNov, photo]);
    expect(find('december')).toEqual([nocDec]);
    expect(find('oct')).toEqual([oldFile]);
    expect(find('2026-11-23')).toEqual([nocNov, photo]);
    expect(find('23/11/2026')).toEqual([nocNov, photo]);
    expect(find('23 nov 2026')).toEqual([nocNov, photo]);
    expect(find('nov 2026')).toEqual([nocNov, dlNov, photo]);
  });

  it('narrows when more words are typed, in any order', () => {
    expect(find('police nov')).toEqual([nocNov]);
    expect(find('nov police')).toEqual([nocNov]);
    expect(find('police dec')).toEqual([nocDec]);
    expect(find('driving dec')).toEqual([]);
  });

  it('still finds a file that has no ID (stored before IDs existed) by name and date', () => {
    expect(find('scan')).toEqual([oldFile]);
    expect(find('14 oct')).toEqual([oldFile]);
  });

  it('finds photos and videos by kind and name', () => {
    expect(find('photo')).toEqual([photo]);
    expect(find('ghat')).toEqual([photo]);
  });
});
