type Invitations = {
  iphone?: string;
  mac?: string;
  android?: string;
};

type TestingRound =
  { status: 'closed' } | { status: 'open'; invitations: Invitations };

// Add public invitations only after the group owner approves them.
// Include Android only after verifying the distribution channel.
export const testingRound: TestingRound = { status: 'closed' };
