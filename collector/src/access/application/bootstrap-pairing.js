// The signature proves the request came from this machine; the challenge proves it was made now, not captured earlier.
// localName is the *.localhost name this office is published under, or null; it goes in the signed answer so the opener can trust it.
export function createBootstrapPairing({ bootstrapChallenges, issuePairingCode, localName = null }) {
  return function bootstrapPairing({ challenge, requestHost }) {
    if (!bootstrapChallenges.redeem(challenge)) return { isFresh: false, issued: null };
    const issued = issuePairingCode({ requestHost });
    return { isFresh: true, issued: issued && { ...issued, localName } };
  };
}
