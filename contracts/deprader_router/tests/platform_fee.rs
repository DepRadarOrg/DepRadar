#![cfg(test)]

use deprader_router::{DepRaderRouter, DepRaderRouterClient, Error, MAX_FEE_BPS};
use soroban_sdk::{
    testutils::Address as _,
    token::{Client as TokenClient, StellarAssetClient},
    Address, Env, String,
};

const AMOUNT: i128 = 10_000;
const DEADLINE: u64 = 1_000_000;

struct Fixture<'a> {
    env: Env,
    client: DepRaderRouterClient<'a>,
    token: TokenClient<'a>,
    admin: Address,
    creator: Address,
}

impl<'a> Fixture<'a> {
    fn setup() -> Self {
        let env = Env::default();
        env.mock_all_auths();
        let contract_id = env.register(DepRaderRouter, ());
        let client = DepRaderRouterClient::new(&env, &contract_id);

        let admin = Address::generate(&env);
        let creator = Address::generate(&env);
        client.initialize(&admin);

        let token_admin = Address::generate(&env);
        let token_id = env
            .register_stellar_asset_contract_v2(token_admin)
            .address();
        let token = TokenClient::new(&env, &token_id);
        StellarAssetClient::new(&env, &token_id).mint(&creator, &(AMOUNT * 10));
        client.allow_token(&token_id);

        Self {
            env,
            client,
            token,
            admin,
            creator,
        }
    }

    fn s(&self, v: &str) -> String {
        String::from_str(&self.env, v)
    }

    fn create_bounty(&self, amount: i128, issue_ref: &str) -> u64 {
        self.client.create_bounty(
            &self.creator,
            &self.s(issue_ref),
            &None,
            &None,
            &None,
            &amount,
            &self.token.address,
            &DEADLINE,
            &0,
            &None,
        )
    }

    fn submit_claim(&self, bounty_id: u64) -> (Address, u32) {
        let claimant = Address::generate(&self.env);
        let claim_id =
            self.client
                .submit_claim(&bounty_id, &claimant, &self.s("https://example.com/proof"));
        (claimant, claim_id)
    }
}

#[test]
fn platform_fee_defaults_to_zero_and_validates_bounds_and_treasury() {
    let f = Fixture::setup();
    assert_eq!(f.client.get_fee_bps(), 0);
    assert_eq!(f.client.get_treasury(), None);

    // Non-zero fee before treasury is configured must fail.
    assert_eq!(
        f.client.try_set_fee_bps(&100),
        Err(Ok(Error::TreasuryNotConfigured)),
    );

    // Setting treasury then exceeding MAX_FEE_BPS (500) must fail.
    let treasury = Address::generate(&f.env);
    f.client.set_treasury(&treasury);
    assert_eq!(f.client.get_treasury(), Some(treasury));
    assert_eq!(
        f.client.try_set_fee_bps(&(MAX_FEE_BPS + 1)),
        Err(Ok(Error::InvalidFeeBps)),
    );

    // Boundary MAX_FEE_BPS (500 = 5%) and resetting back to 0 succeed.
    f.client.set_fee_bps(&MAX_FEE_BPS);
    assert_eq!(f.client.get_fee_bps(), MAX_FEE_BPS);
    f.client.set_fee_bps(&0);
    assert_eq!(f.client.get_fee_bps(), 0);
}

#[test]
fn release_with_zero_fee_sends_full_amount_to_claimant() {
    let f = Fixture::setup();
    let treasury = Address::generate(&f.env);
    f.client.set_treasury(&treasury);
    f.client.set_fee_bps(&0);

    let bounty_id = f.create_bounty(AMOUNT, "npm:zero-fee");
    let (claimant, claim_id) = f.submit_claim(bounty_id);
    f.client.release(&f.admin, &bounty_id, &claim_id);

    assert_eq!(f.token.balance(&claimant), AMOUNT);
    assert_eq!(f.token.balance(&treasury), 0);
    assert_eq!(f.token.balance(&f.client.address), 0);
}

#[test]
fn release_with_nonzero_fee_transfers_fee_to_treasury() {
    let f = Fixture::setup();
    let treasury = Address::generate(&f.env);
    f.client.set_treasury(&treasury);
    // 250 bps = 2.5%
    f.client.set_fee_bps(&250);

    let bounty_id = f.create_bounty(AMOUNT, "npm:nonzero-fee");
    let (claimant, claim_id) = f.submit_claim(bounty_id);
    f.client.release(&f.admin, &bounty_id, &claim_id);

    let expected_fee = (AMOUNT * 250) / 10_000;
    assert_eq!(f.token.balance(&treasury), expected_fee);
    assert_eq!(f.token.balance(&claimant), AMOUNT - expected_fee);
    assert_eq!(f.token.balance(&f.client.address), 0);
}

#[test]
fn release_fee_rounds_down_on_indivisible_amounts() {
    let f = Fixture::setup();
    let treasury = Address::generate(&f.env);
    f.client.set_treasury(&treasury);
    // 333 bps on amount = 101 -> floor(101 * 333 / 10_000) = 3
    f.client.set_fee_bps(&333);

    let amount: i128 = 101;
    let bounty_id = f.create_bounty(amount, "npm:rounding-fee");
    let (claimant, claim_id) = f.submit_claim(bounty_id);
    f.client.release(&f.admin, &bounty_id, &claim_id);

    assert_eq!(f.token.balance(&treasury), 3);
    assert_eq!(f.token.balance(&claimant), 98);
    assert_eq!(f.token.balance(&f.client.address), 0);
}

#[test]
fn release_split_with_nonzero_fee_and_rounding_preserves_total() {
    let f = Fixture::setup();
    let treasury = Address::generate(&f.env);
    f.client.set_treasury(&treasury);
    // 500 bps = 5% on amount = 101 -> fee = 5, distributable = 96
    f.client.set_fee_bps(&500);

    let amount: i128 = 101;
    let bounty_id = f.create_bounty(amount, "npm:split-fee-rounding");
    let (c1, id1) = f.submit_claim(bounty_id);
    let (c2, id2) = f.submit_claim(bounty_id);
    let (c3, id3) = f.submit_claim(bounty_id);

    // 3333 / 3333 / 3334 split of 96: base = 31, 31, 32 (sum 94), remainder 2 -> first share 33
    let shares = soroban_sdk::vec![&f.env, (id1, 3_333u32), (id2, 3_333u32), (id3, 3_334u32)];
    f.client.release_split(&bounty_id, &shares);

    assert_eq!(f.token.balance(&treasury), 5);
    assert_eq!(f.token.balance(&c1), 33);
    assert_eq!(f.token.balance(&c2), 31);
    assert_eq!(f.token.balance(&c3), 32);
    assert_eq!(
        f.token.balance(&treasury)
            + f.token.balance(&c1)
            + f.token.balance(&c2)
            + f.token.balance(&c3),
        amount
    );
    assert_eq!(f.token.balance(&f.client.address), 0);
}
