// SPDX-FileCopyrightText: 2025 Jeci SARL - https://jeci.fr
//
// SPDX-License-Identifier: MPL-2.0

package fr.jeci.collabora.evaluator.doclib.indicator;

import org.alfresco.error.AlfrescoRuntimeException;
import org.alfresco.web.evaluator.BaseEvaluator;
import org.json.simple.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class EditingEvaluator extends BaseEvaluator {

	private static final Logger logger = LoggerFactory.getLogger(EditingEvaluator.class);
	private static final String WRITE_LOCK = "WRITE_LOCK";
	private static final String EPHEMERAL = "EPHEMERAL";

	@Override
	public boolean evaluate(JSONObject jsonObject) {
		try {
			if (logger.isDebugEnabled()) {
				logger.debug("EditingEvaluator - jsonObject" + jsonObject.toString());
			}
			String lockType = (String) getProperty(jsonObject, "cm:lockType");
			String lockLifetime = (String) getProperty(jsonObject, "cm:lockLifetime");
			return WRITE_LOCK.equals(lockType) && EPHEMERAL.equals(lockLifetime);
		} catch (Exception err) {
			throw new AlfrescoRuntimeException("Failed to run UI evaluator: " + err.getMessage());
		}
	}
}
