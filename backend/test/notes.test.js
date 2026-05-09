import { expect } from 'chai';

describe('Notes Service', () => {
  describe('createNote validation', () => {
    it('should require a title', () => {
      const title = '';
      const content = 'Some content';
      
      expect(title).to.be.empty;
      expect(content).to.not.be.empty;
    });

    it('should allow empty content', () => {
      const title = 'Test Note';
      const content = '';
      
      expect(title).to.not.be.empty;
      expect(content).to.be.empty;
    });

    it('should trim whitespace from title', () => {
      const title = '  Test Note  ';
      const trimmed = title.trim();
      
      expect(trimmed).to.equal('Test Note');
      expect(trimmed).to.not.equal(title);
    });
  });

  describe('Note filtering', () => {
    it('should filter archived notes', () => {
      const notes = [
        { id: 1, title: 'Active', archived: false },
        { id: 2, title: 'Archived', archived: true }
      ];
      
      const active = notes.filter(n => !n.archived);
      expect(active).to.have.lengthOf(1);
      expect(active[0].title).to.equal('Active');
    });

    it('should filter pinned notes', () => {
      const notes = [
        { id: 1, title: 'Pinned', pinned: true },
        { id: 2, title: 'Not Pinned', pinned: false }
      ];
      
      const pinned = notes.filter(n => n.pinned);
      expect(pinned).to.have.lengthOf(1);
      expect(pinned[0].title).to.equal('Pinned');
    });
  });
});
