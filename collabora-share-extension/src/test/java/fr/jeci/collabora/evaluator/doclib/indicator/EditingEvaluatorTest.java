// SPDX-FileCopyrightText: 2026 Jeci SARL - https://jeci.fr
//
// SPDX-License-Identifier: MPL-2.0

package fr.jeci.collabora.evaluator.doclib.indicator;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.json.simple.JSONObject;
import org.junit.Test;

public class EditingEvaluatorTest {
	private final EditingEvaluator evaluator = new EditingEvaluator();

	@SuppressWarnings("unchecked")
	private static JSONObject record(String lockType, String lockLifetime) {
		JSONObject properties = new JSONObject();
		if (lockType != null) {
			properties.put("cm:lockType", lockType);
		}
		if (lockLifetime != null) {
			properties.put("cm:lockLifetime", lockLifetime);
		}
		JSONObject node = new JSONObject();
		node.put("properties", properties);
		JSONObject record = new JSONObject();
		record.put("node", node);
		return record;
	}

	@Test
	public void testEphemeralWriteLock() {
		assertTrue(evaluator.evaluate(record("WRITE_LOCK", "EPHEMERAL")));
	}

	@Test
	public void testPersistentWriteLock() {
		assertFalse(evaluator.evaluate(record("WRITE_LOCK", "PERSISTENT")));
	}

	@Test
	public void testReadOnlyLock() {
		assertFalse(evaluator.evaluate(record("READ_ONLY_LOCK", "PERSISTENT")));
	}

	@Test
	public void testNoLock() {
		assertFalse(evaluator.evaluate(record(null, null)));
	}
}
